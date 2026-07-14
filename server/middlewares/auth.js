// import jwt from 'jsonwebtoken'

// //Middleware Function to declare jwt token to get clerkId

// const authUser = async (req,res,next) => {
//     try {

//         const {token} = req.headers

//         if(!token) {
//             return res.json({success:false,message:'Not Authorized Login Again'})
//         }

//         const token_decode = jwt.decode(token)
//         req.auth = token_decode.sub
//         next()

        
//     } catch (error) {
//         console.log(error.message);
//         res.json({success:false,message:error.message})
//     }
// }

// export default authUser





import jwt from 'jsonwebtoken'

const authUser = async (req,res,next) => {
    try {

        const {token} = req.headers

        if(!token) {
            return res.json({
                success:false,
                message:'Not Authorized Login Again'
            })
        }

        const token_decode = jwt.decode(token)

        if(!token_decode) {
            return res.json({
                success:false,
                message:'Invalid Token'
            })
        }

        req.auth = {
            clerkId: token_decode.sub
        }

        next()

    } catch (error) {
        console.log(error.message);
        res.json({
            success:false,
            message:error.message
        })
    }
}

export default authUser
