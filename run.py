import os
import uvicorn
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

if __name__ == "__main__":
    host = os.getenv("AERONEXUS_HOST", "127.0.0.1")
    port = int(os.getenv("AERONEXUS_PORT", "8000"))
    print(f"Starting AeroNexus Platform at http://{host}:{port}")
    print("Note: Operating on simulated airport & flight demonstration dataset.")
    uvicorn.run("backend.main:app", host=host, port=port, reload=True)
