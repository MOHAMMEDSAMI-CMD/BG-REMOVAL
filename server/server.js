import 'dotenv/config'
import express from "express"
import cors from 'cors'
import connectDB from './configs/mongodb.js'
import userRouter from './routes/userRoutes.js'
import imageRouter from './routes/imageRoutes.js'
import { clerkWebhooks } from './controllers/UserController.js'


// App Config

const PORT = process.env.PORT || 4000 

const app = express()


app.post(
    '/api/user/webhooks',
    express.raw({ type: 'application/json' }),
    clerkWebhooks
)

// Initialize Middlewares
app.use(express.json())
app.use(cors())

await connectDB()

// API Routes
app.get('/',(req,res)=>{
    res.send("API Working")
})

app.use('/api/user', userRouter)
app.use('/api/image',imageRouter)

app.listen(PORT, ()=>{
    console.log(`Server Started at ${PORT}`);
    
})