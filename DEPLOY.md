# Deploying EnvGuard (free, always on)

EnvGuard runs as **one web service**: Express serves the API and the built React app.

## 1. Database: MongoDB Atlas
1. Create a free M0 cluster at https://www.mongodb.com/atlas.
2. Create a database user (avoid `@` and `#` in the password).
3. Network Access: allow `0.0.0.0/0` so the hosted app can connect.
4. Copy the connection string and add the database name `envguard`:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/envguard?retryWrites=true&w=majority`

## 2. Web service: Render
1. Push this repo to GitHub.
2. On https://render.com choose **New > Web Service** and connect the repo.
3. Use these settings:
   - Build command: `npm run build`
   - Start command: `npm start`
   - Health check path: `/api/health`
4. Add environment variables:
   - `MONGO_URI` = your Atlas connection string
   - `JWT_SECRET` = a long random text
   - `NODE_ENV` = `production`
5. Deploy. Your live URL looks like `https://envguard-xxxx.onrender.com`.

(`render.yaml` in this repo describes the same setup if you prefer a Blueprint.)

## 3. Keep it awake 24/7
Free Render services go to sleep after a period without traffic, so the first visit can be slow.
Create a free monitor at https://uptimerobot.com that requests
`https://YOUR-URL/api/health` every 5 minutes. Check Render's current free-tier rules before relying on this.

## 4. Check it works
- Open `/api/health`, you should see `{"status":"ok"}`.
- Open the home page, register, create a project, add two environments.
