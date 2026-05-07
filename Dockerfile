# Node.js base image
FROM node:20-alpine as build

# Build arguments (production defaults)
ARG VITE_DEVELOPMENT_MODE=false
ARG VITE_API_BASE_URL=https://api.arkaanalyzer.com/api/
ARG VITE_BACKEND_URL=https://api.arkaanalyzer.com

# Set work directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy project files (including .env)
COPY . .

# Build the app (Vite will use ARG variables during build)
RUN npm run build

# Production stage with nginx
FROM nginx:alpine

# Copy built files from build stage
COPY --from=build /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
