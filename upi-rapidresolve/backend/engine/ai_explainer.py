import os
import re
from typing import Optional, Dict, Any
from dotenv import load_dotenv
from google import genai
from ..state_machine import Transaction

# Load environment variables
load_dotenv()

# Pre-defined fallback templates per error code
FALLBACK_TEMPLATES: Dict[str, str] = {
    "ERR_NPCI_RB_TIMEOUT_504": (
        "Your payment of ₹{amount} was deducted from your account, but the recipient's bank server took too long to confirm receipt. "
        "Our automated resolution system has successfully initiated an instant reversal back to your bank account."
    ),
    "ISO_8583_91_ISSUER_UNAVAILABLE": (
        "The central banking switch encountered an intermittent communication drop before the beneficiary credit could complete. "
        "Your funds are completely safe and a full automated refund has been credited back to your account."
    ),
    "ERR_SWITCH_PACKET_DROP_502": (
        "A network packet drop occurred at the central switch during the settlement verification step. "
        "We have intercepted the interrupted payment and triggered an automatic full refund to your remitter account."
    ),
    "ERR_NPCI_DEEMED_FAILURE_TIMEOUT": (
        "The recipient bank did not respond within the mandatory 30-second UPI settlement window. "
        "In accordance with NPCI guidelines, our automated resolver has released a full refund back to your source account."
    ),
    "DEFAULT": (
        "Your payment of ₹{amount} was debited from your bank account but encountered an unexpected network disruption at the beneficiary leg. "
        "Our automated RapidResolve engine has secured your transaction and initiated an immediate full refund."
    ),
}


def get_canned_fallback(tx: Transaction) -> str:
    """Returns a deterministic, reassuring 2-sentence fallback explanation."""
    error_code = "DEFAULT"
    if tx.failure_analysis and "error_code" in tx.failure_analysis:
        error_code = tx.failure_analysis["error_code"]

    template = FALLBACK_TEMPLATES.get(error_code, FALLBACK_TEMPLATES["DEFAULT"])
    return template.format(amount=f"{tx.amount:,.2f}")


def explain_failure(tx: Transaction) -> str:
    """
    Calls Google Gemini Flash SDK to generate a reassuring 2-sentence explanation.
    Falls back gracefully to canned templates if the key is absent, expired, or API call fails.
    """
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key or api_key.strip() == "":
        return get_canned_fallback(tx)

    error_code = "UNKNOWN_ERROR"
    error_layer = "NPCI_SWITCH"
    error_details = "Transaction processing disrupted"
    if tx.failure_analysis:
        error_code = tx.failure_analysis.get("error_code", error_code)
        error_layer = tx.failure_analysis.get("layer", error_layer)
        error_details = tx.failure_analysis.get("details", error_details)

    prompt = f"""
You are the AI explainability agent for 'UPI RapidResolve', a real-time UPI transaction failure recovery engine in India.
A user just had their UPI transaction fail after their account was debited.

Transaction details:
- Amount: ₹{tx.amount:,.2f}
- Sender VPA: {tx.sender_vpa}
- Receiver VPA: {tx.receiver_vpa}
- Technical Error Code: {error_code}
- Architecture Layer: {error_layer}
- Technical Diagnostics: {error_details}
- Current Resolution State: {tx.state.value}

Task:
Turn this technical error into EXACTLY 2 reassuring, plain-English sentences for the user:
1. Sentence 1: Clearly explain what happened to their money in friendly, non-technical terms without causing panic.
2. Sentence 2: Explain the exact automated recovery action that RapidResolve took to refund or settle their money.

Constraints:
- Output MUST be EXACTLY 2 sentences.
- Do NOT use technical jargon like ISO 8583, TCP timeout, or switch packets.
- Be clear, empathetic, and reassuring.
- Do not output markdown, bullet points, or quotation marks. Only the plain 2 sentences.
"""

    models_to_try = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"]
    
    try:
        client = genai.Client(api_key=api_key)
        for model_name in models_to_try:
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                )
                if response and response.text:
                    cleaned = response.text.strip().replace("\n", " ")
                    if len(cleaned) > 20:
                        return cleaned
            except Exception:
                continue
    except Exception as e:
        print(f"[AI Explainer] API init/call notice: {e}. Using deterministic fallback.")

    return get_canned_fallback(tx)
