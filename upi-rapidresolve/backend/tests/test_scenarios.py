import sys
import os

# Set UTF-8 encoding for stdout on Windows
if sys.platform == "win32":
    import codecs
    sys.stdout = codecs.getwriter("utf-8")(sys.stdout.detach())

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

from backend.state_machine import Transaction, TxState, VALID_TRANSITIONS
from backend.engine.resolver import resolve_transaction
from backend.engine.ai_explainer import get_canned_fallback, explain_failure
from backend.routes.simulation import trigger_simulation, SimulateTriggerRequest, resolve_transaction_endpoint


def test_state_machine_validation():
    print("Testing state machine transitions...")
    tx = Transaction(
        amount=500.0,
        sender_vpa="user@okhdfcbank",
        receiver_vpa="merchant@paytm",
        scenario="SCENARIO_RECEIVER_TIMEOUT",
    )
    assert tx.state == TxState.INITIATED
    
    # Valid transition
    tx.transition_to(TxState.SENDER_DEBITED, "Sender account debited")
    assert tx.state == TxState.SENDER_DEBITED
    assert len(tx.audit_trail) == 1
    
    # Next valid transition
    tx.transition_to(TxState.NPCI_PROCESSING, "NPCI routing")
    assert tx.state == TxState.NPCI_PROCESSING
    
    # Invalid transition check (cannot go from NPCI_PROCESSING straight to RESOLVED_REFUNDED)
    try:
        tx.transition_to(TxState.RESOLVED_REFUNDED, "Illegal leap")
        assert False, "Should have raised ValueError for illegal transition"
    except ValueError as e:
        print(f"  [OK] Caught illegal transition: {e}")


def test_scenario_receiver_timeout():
    print("Testing SCENARIO_RECEIVER_TIMEOUT -> Rule A...")
    req = SimulateTriggerRequest(
        scenario="SCENARIO_RECEIVER_TIMEOUT",
        amount=1200.0,
        sender_vpa="alice@okaxis",
        receiver_vpa="shop@icici"
    )
    tx = trigger_simulation(req)
    assert tx.state == TxState.FAILED_DEBITED
    assert tx.failure_analysis["error_code"] == "ERR_NPCI_RB_TIMEOUT_504"

    # Resolve
    res = resolve_transaction_endpoint(tx.tx_id)
    assert res["transaction"].state == TxState.RESOLVED_REFUNDED
    assert res["resolution"]["applied_rule"] == "RULE_A"
    assert res["transaction"].ai_explanation is not None
    print(f"  [OK] Resolved state: {res['transaction'].state.value}")
    print(f"  [OK] AI explanation: {res['transaction'].ai_explanation}")


def test_scenario_switch_drop():
    print("Testing SCENARIO_NPCI_SWITCH_DROP -> Rule A...")
    req = SimulateTriggerRequest(
        scenario="SCENARIO_NPCI_SWITCH_DROP",
        amount=2500.0,
        sender_vpa="bob@okicici",
        receiver_vpa="seller@ybl"
    )
    tx = trigger_simulation(req)
    assert tx.state == TxState.FAILED_DEBITED
    assert tx.failure_analysis["error_code"] == "ISO_8583_91_ISSUER_UNAVAILABLE"

    # Resolve
    res = resolve_transaction_endpoint(tx.tx_id)
    assert res["transaction"].state == TxState.RESOLVED_REFUNDED
    assert res["resolution"]["applied_rule"] == "RULE_A"
    print(f"  [OK] Resolved state: {res['transaction'].state.value}")


def test_scenario_receiver_success():
    print("Testing SCENARIO_RECEIVER_SUCCESS -> Rule C...")
    req = SimulateTriggerRequest(
        scenario="SCENARIO_RECEIVER_SUCCESS",
        amount=350.0,
        sender_vpa="rohit@okaxis",
        receiver_vpa="cafe@paytm"
    )
    tx = trigger_simulation(req)
    assert tx.state == TxState.RESOLVED_CREDITED
    print(f"  [OK] Terminal state: {tx.state.value}")


if __name__ == "__main__":
    test_state_machine_validation()
    test_scenario_receiver_timeout()
    test_scenario_switch_drop()
    test_scenario_receiver_success()
    print("\nALL BACKEND TESTS PASSED SUCCESSFULLY!")
