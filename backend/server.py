from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, date
import csv
import io
from fastapi.responses import StreamingResponse

import utils.transport
import utils.session
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Define Models
class MoodEntry(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = "default_user"  # For MVP, using single user
    date: date
    mood_type: str  # "default" or custom mood type name
    mood_value: int  # 1-5 for default moods
    emoji: str
    mood_name: str
    notes: Optional[str] = ""
    created_at: datetime = Field(default_factory=datetime.utcnow)

class MoodEntryCreate(BaseModel):
    date: date
    mood_type: str = "default"
    mood_value: int
    emoji: str
    mood_name: str
    notes: Optional[str] = ""

class CustomMood(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = "default_user"
    name: str
    emoji: str
    color: str = "#3B82F6"
    created_at: datetime = Field(default_factory=datetime.utcnow)

class CustomMoodCreate(BaseModel):
    name: str
    emoji: str
    color: str = "#3B82F6"

class DashboardStats(BaseModel):
    total_entries: int
    current_streak: int
    most_common_mood: str
    average_mood: float
    recent_entries: List[MoodEntry]

# Mood Routes
@api_router.post("/moods", response_model=MoodEntry)
async def create_mood_entry(mood_data: MoodEntryCreate):
    # Check if entry already exists for this date
    existing = await db.mood_entries.find_one({
        "user_id": "default_user",
        "date": mood_data.date.isoformat()
    })
    
    if existing:
        # Update existing entry
        mood_dict = mood_data.dict()
        mood_dict["date"] = mood_data.date.isoformat()
        await db.mood_entries.update_one(
            {"_id": existing["_id"]},
            {"$set": mood_dict}
        )
        mood_obj = MoodEntry(id=existing["id"], **mood_dict)
    else:
        # Create new entry
        mood_dict = mood_data.dict()
        mood_dict["date"] = mood_data.date.isoformat()
        mood_obj = MoodEntry(**mood_dict)
        # Convert the mood object to dict and ensure date is string for MongoDB
        mood_doc = mood_obj.dict()
        mood_doc["date"] = mood_data.date.isoformat()
        await db.mood_entries.insert_one(mood_doc)
    
    return mood_obj

@api_router.get("/moods", response_model=List[MoodEntry])
async def get_mood_entries(limit: int = 100):
    moods = await db.mood_entries.find({"user_id": "default_user"}).sort("date", -1).limit(limit).to_list(limit)
    return [MoodEntry(**{**mood, "date": datetime.fromisoformat(mood["date"]).date()}) for mood in moods]

@api_router.get("/moods/date/{date}")
async def get_mood_by_date(date: date):
    mood = await db.mood_entries.find_one({
        "user_id": "default_user",
        "date": date.isoformat()
    })
    if mood:
        return MoodEntry(**{**mood, "date": datetime.fromisoformat(mood["date"]).date()})
    return None

# Custom Mood Routes
@api_router.post("/custom-moods", response_model=CustomMood)
async def create_custom_mood(custom_mood: CustomMoodCreate):
    mood_obj = CustomMood(**custom_mood.dict())
    await db.custom_moods.insert_one(mood_obj.dict())
    return mood_obj

@api_router.get("/custom-moods", response_model=List[CustomMood])
async def get_custom_moods():
    moods = await db.custom_moods.find({"user_id": "default_user"}).to_list(100)
    return [CustomMood(**mood) for mood in moods]

@api_router.delete("/custom-moods/{mood_id}")
async def delete_custom_mood(mood_id: str):
    result = await db.custom_moods.delete_one({"id": mood_id, "user_id": "default_user"})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Custom mood not found")
    return {"message": "Custom mood deleted successfully"}

# Dashboard and Analytics
@api_router.get("/dashboard", response_model=DashboardStats)
async def get_dashboard_stats():
    # Get all mood entries
    moods = await db.mood_entries.find({"user_id": "default_user"}).sort("date", -1).to_list(1000)
    
    if not moods:
        return DashboardStats(
            total_entries=0,
            current_streak=0,
            most_common_mood="No data",
            average_mood=0.0,
            recent_entries=[]
        )
    
    # Calculate stats
    total_entries = len(moods)
    
    # Calculate current streak (consecutive days with entries)
    current_streak = 0
    today = date.today()
    check_date = today
    
    for i in range(30):  # Check last 30 days
        day_mood = next((m for m in moods if m["date"] == check_date.isoformat()), None)
        if day_mood:
            current_streak += 1
        else:
            break
        check_date = date.fromordinal(check_date.toordinal() - 1)
    
    # Most common mood
    mood_counts = {}
    total_mood_value = 0
    for mood in moods:
        mood_name = mood["mood_name"]
        mood_counts[mood_name] = mood_counts.get(mood_name, 0) + 1
        total_mood_value += mood["mood_value"]
    
    most_common_mood = max(mood_counts, key=mood_counts.get) if mood_counts else "No data"
    average_mood = total_mood_value / len(moods) if moods else 0.0
    
    # Recent entries (last 5)
    recent_entries = [
        MoodEntry(**{**mood, "date": datetime.fromisoformat(mood["date"]).date()}) 
        for mood in moods[:5]
    ]
    
    return DashboardStats(
        total_entries=total_entries,
        current_streak=current_streak,
        most_common_mood=most_common_mood,
        average_mood=round(average_mood, 1),
        recent_entries=recent_entries
    )

# Export functionality
@api_router.get("/export/csv")
async def export_moods_csv():
    moods = await db.mood_entries.find({"user_id": "default_user"}).sort("date", 1).to_list(1000)
    
    if not moods:
        raise HTTPException(status_code=404, detail="No mood data found")
    
    # Create CSV content
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write header
    writer.writerow(["Date", "Mood", "Emoji", "Value", "Type", "Notes", "Created At"])
    
    # Write data
    for mood in moods:
        writer.writerow([
            mood["date"],
            mood["mood_name"],
            mood["emoji"],
            mood["mood_value"],
            mood["mood_type"],
            mood.get("notes", ""),
            mood["created_at"]
        ])
    
    output.seek(0)
    
    # Return as streaming response
    return StreamingResponse(
        io.StringIO(output.getvalue()),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=mood_data.csv"}
    )

# Test route
@api_router.get("/")
async def root():
    return {"message": "Mood Tracker API is running!"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()