import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import uvicorn

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
from app import create_app


if __name__ == "__main__":
    # Keep browser data separate from the developer's database.
    with TemporaryDirectory(prefix="gather-e2e-") as directory:
        app = create_app(
            database_path=str(Path(directory) / "events.sqlite3"),
            admin_email="admin@example.test",
            admin_password="e2e-admin-password",
        )
        uvicorn.run(app, host="127.0.0.1", port=18080)
