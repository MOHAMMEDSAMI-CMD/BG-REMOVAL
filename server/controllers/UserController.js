import { Webhook } from "svix"
import userModel from '../models/userModel.js'
import Razorpay from "razorpay";
import transactionModel from "../models/transactionModel.js"
import { clerkClient } from "@clerk/express";


// API Controller Function to Manage Clerk User with database
// http://localhost:400/pi/user/webhooks

const clerkWebhooks = async (req, res) => {
    console.log("Webhook Hit");
    try {

        const whook = new Webhook(process.env.CLERK_WEBHOOK_SECRET)

        await whook.verify(JSON.stringify(req.body), {
            "svix-id": req.headers["svix-id"],
            "svix-timestamp": req.headers["svix-timestamp"],
            "svix-signature": req.headers["svix-signature"]
        })

        const { data, type } = req.body;


        switch (type) {
            case "user.created": {
                console.log("User Created Event:", data);

                const userData = {
                    clerkId: data.id,
                    email: data.email_addresses[0].email_address,
                    firstName: data.first_name,
                    lastName: data.last_name,
                    photo: data.image_url

                }

                await userModel.create(userData)
                res.json({})

                break;
            }

            case "user.updated": {

                const userData = {
                    email: data.email_addresses[0].email_address,
                    firstName: data.first_name,
                    lastName: data.last_name,
                    photo: data.image_url

                }

                await userModel.findOneAndUpdate({ clerkId: data.id }, userData)
                res.json({})

                break;
            }

            case "user.deleted": {

                await userModel.findOneAndDelete({ clerkId: data.id })
                res.json({})

                break;
            }



            default:
                break;
        }

    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message })

    }
}




// API Controller function to get user available credits data


const userCredits = async (req, res) => {
    try {
        const { clerkId } = req.auth;

        let userData = await userModel.findOne({ clerkId });

        if (!userData) {

            const clerkUser = await clerkClient.users.getUser(clerkId);

            userData = await userModel.create({
                clerkId,
                email: clerkUser.emailAddresses[0].emailAddress,
                firstName: clerkUser.firstName,
                lastName: clerkUser.lastName,
                photo: clerkUser.imageUrl,
                creditBalance: 5
            });

            console.log("New User Created:", userData);
        }

        res.json({
            success: true,
            credits: userData.creditBalance
        });

    } catch (error) {
        console.log(error.message);
        res.json({
            success: false,
            message: error.message
        });
    }
};

// Gateway initialize


console.log("Razorpay ID:", process.env.RAZORPAY_KEY_ID);
console.log("Razorpay Secret:", process.env.RAZORPAY_KEY_SECRET ? "Loaded" : "Missing");


const razorpayInstance = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
})

// API to make payment for credits

const paymentRazorpay = async (req, res) => {
    try {
        const { clerkId } = req.auth
        const { planId } = req.body
        const userData = await userModel.findOne({ clerkId })

        if (!userData || !planId) {
            return res.json({ success: false, message: 'Invalid Credentials' })
        }

        let credits, plan, amount, date

        switch (planId) {
            case 'Basic':
                plan = 'Basic'
                credits = 100
                amount = 10
                break;

            case 'Advanced':
                plan = 'Advanced'
                credits = 500
                amount = 50
                break;

            case 'Business':
                plan = 'Business'
                credits = 5000
                amount = 250
                break;

            default:
                break;
        }


        date = Date.now()

        // Creating Transaction
        const transactionData = {
            clerkId,
            plan,
            amount,
            credits,
            date
        }

        const newTransaction = await transactionModel.create(transactionData)

        const options = {
            amount: amount * 100,
            currency: process.env.CURRENCY,
            receipt: newTransaction._id.toString()
        }

        // await razorpayInstance.orders.create(options, (error, order) => {
        //     if (error) {
        //         res.json({ success: false, message: error })
        //     }
        //     res.json({ success: true, order })
        // })

        const order = await razorpayInstance.orders.create(options);

        res.json({
            success: true,
            order
        });


    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message })
    }
}

// API Controller function to verify razorpay payment
const verifyRazorpay = async (req, res) => {
    try {

        const { razorpay_order_id } = req.body

        const orderInfo = await razorpayInstance.orders.fetch(razorpay_order_id)

        if (orderInfo.status === 'paid') {

            const transactionData = await transactionModel.findById(orderInfo.receipt)
            if (transactionData.payment) {
                return res.json({ success: false, message: 'Payment failed' })
            }

            // Added Credits in user data
            const userData = await userModel.findOne({ clerkId: transactionData.clerkId })
            const creditBalance = userData.creditBalance + transactionData.credits
            await userModel.findByIdAndUpdate(userData._id, { creditBalance })

            // Marking the payment true
            await transactionModel.findByIdAndUpdate(transactionData._id, { payment: true })

            res.json({ success: true, messge: 'Credits Added' });
        }

    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message })
    }
}






export { clerkWebhooks, userCredits, paymentRazorpay, verifyRazorpay }