# Use a slim version of Node for a smaller image size
FROM node:20-slim

# Create app directory
WORKDIR /usr/src/app

# Copy package files first to leverage Docker cache for layers
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of your application code
COPY . .

# Expose the port your app runs on (e.g., 3000)
EXPOSE 3000

# Start the application
CMD ["npm", "start"]