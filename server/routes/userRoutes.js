import express from 'express'
import { clerkWebhooks, paymentRazorpay, userCredits, verifyRazorpay } from "../controllers/UserController.js";
import authUser from '../middlewares/auth.js';

const userRouter = express.Router()

userRouter.get('/credits',authUser,userCredits)
userRouter.post('/pay-razor',authUser,paymentRazorpay)
userRouter.post('/verify-razor',authUser,verifyRazorpay)
userRouter.post('/webhooks', clerkWebhooks)

export default userRouter