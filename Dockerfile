FROM node:18-alpine

WORKDIR /app

# Copy the proxy server file
COPY server.js .

# Expose the port
EXPOSE 3001

# Run the server
CMD ["node", "server.js"]
