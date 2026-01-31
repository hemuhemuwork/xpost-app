#!/bin/bash
# Load environment variables from bash profile
source ~/.bash_profile 2>/dev/null || source ~/.bashrc 2>/dev/null

# Export for Next.js
export GEMINI_API_KEY="$GEMINI_API_KEY"
export ANTHROPIC_API_KEY="$ANTHROPIC_API_KEY"

# Start the development server
npm run dev
