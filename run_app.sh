#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}    LTR Movie Demo Application${NC}"
echo -e "${BLUE}========================================${NC}"

# Check if setup_env.sh exists
if [ ! -f "setup_env.sh" ]; then
    echo -e "${RED}Error: setup_env.sh not found in current directory${NC}"
    exit 1
fi

# Make setup_env.sh executable
chmod +x setup_env.sh

echo -e "${GREEN}Step 1: Running environment setup...${NC}"
# Execute the setup script
./setup_env.sh

# Check if setup was successful
if [ $? -ne 0 ]; then
    echo -e "${RED}Error: Environment setup failed${NC}"
    exit 1
fi

echo -e "${GREEN}Step 2: Activating virtual environment...${NC}"
# Activate virtual environment
source venv/bin/activate

# Check if activation was successful
if [ $? -ne 0 ]; then
    echo -e "${RED}Error: Failed to activate virtual environment${NC}"
    exit 1
fi

echo -e "${GREEN}Step 3: Loading environment variables...${NC}"
# Load environment variables
if [ -f ".env" ]; then
    source .env
    echo -e "${GREEN}Environment variables loaded successfully${NC}"
else
    echo -e "${RED}Error: .env file not found${NC}"
    exit 1
fi

echo -e "${GREEN}Step 4: Starting Flask application...${NC}"
echo -e "${BLUE}Application will be available at: http://localhost:${APP_PORT:-5000}${NC}"
echo -e "${BLUE}Press Ctrl+C to stop the application${NC}"
echo ""

# Start the Flask application
python app.py
