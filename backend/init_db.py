from database import engine, Base
import models

def init_db():
    print("Dropping old database tables...")
    Base.metadata.drop_all(bind=engine)
    print("Creating new database tables for rebuild...")
    Base.metadata.create_all(bind=engine)
    print("Database initialization complete!")

if __name__ == "__main__":
    init_db()
