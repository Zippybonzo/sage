FROM node:22
# Please inform us if there's any issues with this Dockerfile, either in
# the Sage Discord server or on the Sage talk page on Wikipedia.

# Resolve dependencies
RUN npm i -g typescript
RUN mkdir /tmp/frontend && mkdir /tmp/backend

## Deps (Frontend)
COPY frontend/package*.json /app/frontend/
RUN cd /app/frontend && npm i

## Deps (Backend)
COPY backend/package*.json /app/backend/
RUN cd /app/backend && npm i

## Run tests
# Still working on this...

# Setup project files
COPY . /app
RUN cd /app && node scripts/build.js

# Expose Sage port
ENV PORT 45990
EXPOSE 45990

# Start command
WORKDIR /app/backend

ENV TZ utc
# Turns on secure cookies and the public address
ENV NODE_ENV production
CMD [ "npm", "start" ]