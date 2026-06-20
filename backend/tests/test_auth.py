def test_health_check(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_signup_and_login(client):
    signup = client.post("/api/auth/signup", json={"email": "user@test.com", "password": "securepass1"})
    assert signup.status_code == 201
    assert signup.json()["email"] == "user@test.com"

    login = client.post("/api/auth/login", json={"email": "user@test.com", "password": "securepass1"})
    assert login.status_code == 200
    assert "access_token" in login.json()


def test_protected_route_requires_auth(client):
    response = client.get("/api/dashboard")
    assert response.status_code == 403


def test_dashboard_empty(client, auth_headers):
    response = client.get("/api/dashboard", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["overview"]["total_income"] == "0"
    assert data["overview"]["total_expenses"] == "0"
