"""AWS failures never block saving a message. No live AWS.

boto3 raises two unrelated families: ClientError (AWS answered with an error) and
BotoCoreError (AWS was never reached: network, timeout, credentials, profile).
"""
import pytest
from botocore.exceptions import (
    ClientError, EndpointConnectionError, NoCredentialsError, ProfileNotFound, ReadTimeoutError,
)

from donor_outreach.api.messages import store
from donor_outreach.clients.agent import AgentClient
from donor_outreach.clients.agent import service as agent_service
from donor_outreach.clients.memory import MemoryClient
from donor_outreach.clients.memory import service as memory_service

PROFILE_MISSING = ProfileNotFound(profile="nope")

ERRORS = [
    ClientError({"Error": {"Code": "ThrottlingException", "Message": "slow down"}}, "Op"),
    EndpointConnectionError(endpoint_url="https://example.invalid"),
    ReadTimeoutError(endpoint_url="https://example.invalid"),
    NoCredentialsError(),
]


@pytest.fixture(params=ERRORS, ids=lambda e: type(e).__name__)
def call_error(request):
    """An error raised when an AWS call is made."""
    return request.param


def raiser(error):
    def _raise(*args, **kwargs):
        raise error
    return _raise


def break_client(monkeypatch, name, method, error):
    """Make one method of store.<name> raise."""
    monkeypatch.setattr(getattr(store, name), method, raiser(error))


def break_constructor(monkeypatch, name):
    """Make creating store.<name> raise, as boto3 does when AWS_PROFILE doesn't exist."""
    monkeypatch.setattr(store, name, raiser(PROFILE_MISSING))


def detect_spanish(monkeypatch):
    monkeypatch.setattr(store.ComprehendClient, "detect_language", lambda self, text: ("es", 0.99))


@pytest.fixture
def campaign_id(client):
    return client.post("/campaigns", json={
        "name": "AWS Down", "goal_amt": 1000, "description": "x", "def_lang": "en",
    }).get_json()["id"]


def post_inbound(client, campaign_id):
    return client.post(f"/campaigns/{campaign_id}/messages/inbound",
                       json={"donor_name": "Carlos Mendez", "original_text": "Muchas gracias"})


def post_outbound(client, campaign_id):
    return client.post(f"/campaigns/{campaign_id}/messages/outbound", json={
        "donor_name": "Carlos Mendez", "original_text": "Thank you", "target_language": "es",
    })


def assert_saved(client, resp, *, status_code=201, **expected):
    """The response is right, and so is what a later read finds in the database."""
    assert resp.status_code == status_code
    stored = client.get(f"/messages/{resp.get_json()['id']}").get_json()
    for data in (resp.get_json(), stored):
        assert {k: data[k] for k in expected} == expected


# --- Inbound (v1 fallback) ---------------------------------------------------

INBOUND_NO_COMPREHEND = {   # documented: fall back to the campaign's language
    "original_text": "Muchas gracias", "original_language": "en",
    "translated_text": "Muchas gracias", "draft_reply": None, "status": "pending_review",
}
INBOUND_NO_TRANSLATE = {
    "original_text": "Muchas gracias", "original_language": "es",
    "translated_text": None, "draft_reply": None, "status": "pending_review",
}


def test_inbound_saves_when_comprehend_fails(client, campaign_id, monkeypatch, call_error):
    break_client(monkeypatch, "ComprehendClient", "detect_language", call_error)
    assert_saved(client, post_inbound(client, campaign_id), **INBOUND_NO_COMPREHEND)


def test_inbound_saves_when_translate_fails(client, campaign_id, monkeypatch, call_error):
    detect_spanish(monkeypatch)
    break_client(monkeypatch, "TranslateClient", "translate_text", call_error)
    assert_saved(client, post_inbound(client, campaign_id), **INBOUND_NO_TRANSLATE)


def test_inbound_saves_when_comprehend_cannot_be_created(client, campaign_id, monkeypatch):
    break_constructor(monkeypatch, "ComprehendClient")
    assert_saved(client, post_inbound(client, campaign_id), **INBOUND_NO_COMPREHEND)


def test_inbound_saves_when_translate_cannot_be_created(client, campaign_id, monkeypatch):
    detect_spanish(monkeypatch)
    break_constructor(monkeypatch, "TranslateClient")
    assert_saved(client, post_inbound(client, campaign_id), **INBOUND_NO_TRANSLATE)


def test_inbound_saves_when_agent_client_cannot_be_created(client, campaign_id, monkeypatch):
    monkeypatch.setattr(agent_service, "get_session", raiser(PROFILE_MISSING))
    monkeypatch.setattr(store, "AgentClient", lambda: AgentClient(
        runtime_arn="arn:aws:bedrock-agentcore:us-east-1:000000000000:runtime/Test-abc", enabled=True))
    assert_saved(client, post_inbound(client, campaign_id), **INBOUND_NO_COMPREHEND)


# --- Outbound ----------------------------------------------------------------

def test_outbound_saves_when_translate_fails(client, campaign_id, monkeypatch, call_error):
    break_client(monkeypatch, "TranslateClient", "translate_text", call_error)
    assert_saved(client, post_outbound(client, campaign_id),
                 original_text="Thank you", translated_text=None)


def test_outbound_saves_when_translate_cannot_be_created(client, campaign_id, monkeypatch):
    break_constructor(monkeypatch, "TranslateClient")
    assert_saved(client, post_outbound(client, campaign_id),
                 original_text="Thank you", translated_text=None)


# --- Editing -----------------------------------------------------------------

def edit(client, message):
    return client.put(f"/messages/{message['id']}", json={"original_text": "Corrected"})


def test_inbound_edit_saves_when_comprehend_fails(client, campaign_id, monkeypatch, call_error):
    message = post_inbound(client, campaign_id).get_json()
    break_client(monkeypatch, "ComprehendClient", "detect_language", call_error)
    assert_saved(client, edit(client, message), status_code=200, original_text="Corrected",
                 original_language="en", translated_text="Corrected")


def test_inbound_edit_saves_when_comprehend_cannot_be_created(client, campaign_id, monkeypatch):
    message = post_inbound(client, campaign_id).get_json()
    break_constructor(monkeypatch, "ComprehendClient")
    assert_saved(client, edit(client, message), status_code=200, original_text="Corrected",
                 original_language="en", translated_text="Corrected")


def test_edit_drops_stale_translation_when_translate_fails(client, campaign_id, monkeypatch, call_error):
    message = post_outbound(client, campaign_id).get_json()
    assert message["translated_text"] == "[es] Thank you"
    break_client(monkeypatch, "TranslateClient", "translate_text", call_error)
    assert_saved(client, edit(client, message), status_code=200,
                 original_text="Corrected", translated_text=None)


def test_edit_saves_when_translate_cannot_be_created(client, campaign_id, monkeypatch):
    message = post_outbound(client, campaign_id).get_json()
    break_constructor(monkeypatch, "TranslateClient")
    assert_saved(client, edit(client, message), status_code=200,
                 original_text="Corrected", translated_text=None)


# --- Approve -----------------------------------------------------------------

def test_approve_succeeds_when_memory_client_cannot_be_created(client, campaign_id, monkeypatch):
    message = post_inbound(client, campaign_id).get_json()
    monkeypatch.setattr(memory_service, "get_client", raiser(PROFILE_MISSING))
    monkeypatch.setattr(store, "MemoryClient", lambda: MemoryClient(memory_id="TESTMEM0001"))

    resp = client.post(f"/messages/{message['id']}/approve", json={"reply_text": "De nada"})

    assert resp.status_code == 201
    assert resp.get_json()["memory_saved"] is False
    assert client.get(f"/messages/{message['id']}").get_json()["status"] == "approved"
