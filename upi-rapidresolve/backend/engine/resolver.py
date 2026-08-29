from datetime import datetime, timezone
from typing import Dict, Any
import uuid
from ..state_machine import Transaction, TxState


def resolve_transaction(tx: Transaction, force_timeout: bool = False) -> Dict[str, Any]:
    """
    Executes deterministic resolution rules on a transaction based on NPCI UPI dispute guidelines:
    - Rule A: Sender DEBITED + Receiver FAILED -> Generate reversal payload -> REVERSAL_INITIATED -> RESOLVED_REFUNDED
    - Rule B: Sender DEBITED + Receiver PENDING (<= 30s) -> Stay RECEIVER_PENDING, mark retry_scheduled=True
    - Rule C: Sender DEBITED + Receiver CONFIRMED -> RESOLVED_CREDITED
    - Fallback: Receiver PENDING (> 30s) -> Treat as failed leg -> Apply Rule A (RESOLVED_REFUNDED)
    """
    now = datetime.now(timezone.utc)
    try:
        created_time = datetime.fromisoformat(tx.created_at)
        elapsed_seconds = (now - created_time).total_seconds()
    except Exception:
        elapsed_seconds = 0.0

    resolution_info = {
        "applied_rule": None,
        "action": None,
        "details": {},
    }

    # If already in terminal state, return current status
    if tx.state in [TxState.RESOLVED_REFUNDED, TxState.RESOLVED_CREDITED]:
        resolution_info["applied_rule"] = "TERMINAL_STATE"
        resolution_info["action"] = f"Transaction already in terminal state: {tx.state.value}"
        return resolution_info

    # RULE C: Beneficiary confirmation received -> Credit confirmed
    if tx.receiver_status == "CONFIRMED":
        if tx.state in [TxState.NPCI_PROCESSING, TxState.RECEIVER_PENDING]:
            tx.transition_to(
                TxState.RESOLVED_CREDITED,
                reason="Rule C: Beneficiary credit confirmation received. Transaction settled successfully.",
                details={
                    "settlement_ref": f"SETTLE_{uuid.uuid4().hex[:8].upper()}",
                    "beneficiary_vpa": tx.receiver_vpa,
                    "amount": tx.amount,
                },
            )
            resolution_info["applied_rule"] = "RULE_C"
            resolution_info["action"] = "Credited to beneficiary"
            return resolution_info

    # RULE A: Explicit Failure at Beneficiary or Switch
    if tx.state == TxState.FAILED_DEBITED or tx.receiver_status == "FAILED":
        reversal_id = f"REV_{uuid.uuid4().hex[:8].upper()}"
        
        # Step 1: Reversal initiated
        if tx.state != TxState.REVERSAL_INITIATED and tx.state != TxState.RESOLVED_REFUNDED:
            tx.transition_to(
                TxState.REVERSAL_INITIATED,
                reason="Rule A: Sender debited but receiver leg failed. Initiating automatic UPI reversal.",
                details={
                    "reversal_id": reversal_id,
                    "initiator": "NPCI_AUTO_RESOLVER",
                    "source_vpa": tx.sender_vpa,
                    "amount": tx.amount,
                },
            )

        # Step 2: Instant Refund Credited
        tx.transition_to(
            TxState.RESOLVED_REFUNDED,
            reason="Rule A: Reversal settlement acknowledged by remitter bank. Full refund credited.",
            details={
                "refund_arn": f"ARN_{uuid.uuid4().hex[:12].upper()}",
                "remitter_vpa": tx.sender_vpa,
                "amount": tx.amount,
                "status": "CREDIT_CONFIRMED",
            },
        )
        
        resolution_info["applied_rule"] = "RULE_A"
        resolution_info["action"] = "Full refund executed back to sender"
        resolution_info["details"] = {"reversal_id": reversal_id, "amount": tx.amount}
        return resolution_info

    # RECEIVER_PENDING handling (Rule B vs Fallback)
    if tx.state in [TxState.RECEIVER_PENDING, TxState.NPCI_PROCESSING]:
        if force_timeout or elapsed_seconds > 30.0:
            # FALLBACK: Inquiry timeout exceeded 30s limit
            tx.receiver_status = "FAILED"
            if not tx.failure_analysis:
                tx.failure_analysis = {
                    "error_code": "ERR_NPCI_DEEMED_FAILURE_TIMEOUT",
                    "layer": "BENEFICIARY_SWITCH",
                    "details": "Beneficiary bank sync window expired (>30s). Rule A fallback triggered.",
                }
            
            reversal_id = f"REV_{uuid.uuid4().hex[:8].upper()}"
            tx.transition_to(
                TxState.REVERSAL_INITIATED,
                reason="Fallback: 30-second beneficiary inquiry threshold elapsed without confirmation. Treating as deemed failure.",
                details={
                    "reversal_id": reversal_id,
                    "elapsed_seconds": round(elapsed_seconds, 1),
                    "policy": "NPCI_AUTOMATED_DISPUTE_RESOLUTION_v2",
                },
            )
            tx.transition_to(
                TxState.RESOLVED_REFUNDED,
                reason="Fallback: Reversal completed. Funds safely restored to sender account.",
                details={
                    "refund_arn": f"ARN_{uuid.uuid4().hex[:12].upper()}",
                    "remitter_vpa": tx.sender_vpa,
                    "amount": tx.amount,
                },
            )
            resolution_info["applied_rule"] = "FALLBACK_TIMEOUT_RULE_A"
            resolution_info["action"] = "Auto-reversal executed after 30s timeout window"
            return resolution_info
        else:
            # RULE B: Active polling within 30s SLA window
            if tx.state != TxState.RECEIVER_PENDING:
                tx.transition_to(
                    TxState.RECEIVER_PENDING,
                    reason="Rule B: Beneficiary status pending. Queued for periodic sync inquiry.",
                    details={"elapsed_seconds": round(elapsed_seconds, 1)},
                )
            tx.retry_scheduled = True
            resolution_info["applied_rule"] = "RULE_B"
            resolution_info["action"] = "Retry scheduled; inquiry in progress within 30s SLA"
            resolution_info["details"] = {
                "elapsed_seconds": round(elapsed_seconds, 1),
                "retry_scheduled": True,
            }
            return resolution_info

    resolution_info["applied_rule"] = "NO_OP"
    resolution_info["action"] = f"No rule matched for state {tx.state.value}"
    return resolution_info
