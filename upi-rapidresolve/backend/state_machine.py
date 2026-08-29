from enum import Enum
from typing import Dict, List, Optional, Any
from datetime import datetime, timezone
import uuid
from pydantic import BaseModel, Field


class TxState(str, Enum):
    INITIATED = "INITIATED"
    SENDER_DEBITED = "SENDER_DEBITED"
    NPCI_PROCESSING = "NPCI_PROCESSING"
    RECEIVER_PENDING = "RECEIVER_PENDING"
    FAILED_DEBITED = "FAILED_DEBITED"
    REVERSAL_INITIATED = "REVERSAL_INITIATED"
    RESOLVED_REFUNDED = "RESOLVED_REFUNDED"
    RESOLVED_CREDITED = "RESOLVED_CREDITED"


# Enforce legal state transitions
VALID_TRANSITIONS: Dict[TxState, List[TxState]] = {
    TxState.INITIATED: [TxState.SENDER_DEBITED],
    TxState.SENDER_DEBITED: [TxState.NPCI_PROCESSING],
    TxState.NPCI_PROCESSING: [
        TxState.RECEIVER_PENDING,
        TxState.FAILED_DEBITED,
        TxState.RESOLVED_CREDITED,
    ],
    TxState.RECEIVER_PENDING: [
        TxState.RESOLVED_CREDITED,
        TxState.FAILED_DEBITED,
        TxState.REVERSAL_INITIATED,
    ],
    TxState.FAILED_DEBITED: [TxState.REVERSAL_INITIATED],
    TxState.REVERSAL_INITIATED: [TxState.RESOLVED_REFUNDED],
    TxState.RESOLVED_REFUNDED: [],
    TxState.RESOLVED_CREDITED: [],
}


class AuditEvent(BaseModel):
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    from_state: Optional[TxState] = None
    to_state: TxState
    reason: str
    details: Optional[Dict[str, Any]] = None


class Transaction(BaseModel):
    tx_id: str = Field(default_factory=lambda: f"TXN_{uuid.uuid4().hex[:10].upper()}")
    upi_ref_id: str = Field(default_factory=lambda: f"UPI{uuid.uuid4().int % 10**12:012d}")
    amount: float
    sender_vpa: str
    receiver_vpa: str
    scenario: str
    state: TxState = TxState.INITIATED
    receiver_status: str = "INITIATED"  # INITIATED, PENDING, FAILED, CONFIRMED
    failure_analysis: Optional[Dict[str, Any]] = None
    ai_explanation: Optional[str] = None
    retry_scheduled: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    audit_trail: List[AuditEvent] = Field(default_factory=list)

    def transition_to(self, next_state: TxState, reason: str, details: Optional[Dict[str, Any]] = None) -> None:
        """Transitions transaction to next_state enforcing legal state transitions."""
        allowed = VALID_TRANSITIONS.get(self.state, [])
        if next_state not in allowed:
            raise ValueError(
                f"Illegal state transition from {self.state.value} to {next_state.value}. "
                f"Allowed next states: {[s.value for s in allowed]}"
            )
        
        previous_state = self.state
        self.state = next_state
        self.updated_at = datetime.now(timezone.utc).isoformat()
        
        event = AuditEvent(
            timestamp=self.updated_at,
            from_state=previous_state,
            to_state=next_state,
            reason=reason,
            details=details or {},
        )
        self.audit_trail.append(event)


# In-memory transaction repository
TRANSACTIONS: Dict[str, Transaction] = {}
