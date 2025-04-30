#!/bin/bash

# Exit immediately if a command exits with a non-zero status.
set -e

# Variables
BUILD_DIR="build"
ZIP_FILE="build.zip"
REMOTE_SERVER="root@139.59.47.69"
REMOTE_PATH="/var/www/waliachandan"

# Display the current status of the deployment
echo "🛠 Building React app..."
npm run build

# Create a zip file of the build directory
echo "📦 Creating zip file..."
7z a $ZIP_FILE $BUILD_DIR

# Upload the build.zip file to the server
echo "🚀 Uploading build.zip to server..."
scp $ZIP_FILE $REMOTE_SERVER:$REMOTE_PATH

# Deploy the new build on the server
echo "🔧 Deploying on server..."
ssh $REMOTE_SERVER << 'ENDSSH'
  # Navigate to the deployment directory
  cd /var/www/waliachandan

  # Clean up old build files
  echo "🧹 Removing old build..."
  rm -rf build

  # Extract the new build
  echo "📂 Extracting new build..."
  unzip -o build.zip

  # Remove the zip file after extraction
  echo "🧹 Cleaning up zip..."
  rm build.zip
ENDSSH

# Success message after deployment
echo "✅ Deployment completed successfully!"
