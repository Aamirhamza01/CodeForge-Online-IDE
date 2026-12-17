import express from "express";
import redis, { createClient } from "redis";
import { prisma } from "./db";
import { SubmissionsStatus } from "./generated/prisma/enums";
import cors from "cors"; 


const app = express();
app.use(express.json())
app.use(cors())

const client=createClient();
client.connect();

app.post("/submission",async (req,res)=>{
   const code=req.body.code;
   const language=req.body.language;
   const response = await prisma.submissions.create({
    data:{
        language,
        code,
        status:"Processing"
    }
   })
   await client.lPush("problem",JSON.stringify({submissionId:response.id,code,language}));

   res.json({
    message:"Processing",
    id:response.id
    
   })
})


app.post("/submission/:submissionId",async (req,res)=>{
    const response = await prisma.submissions.findFirst({
        where:{
            id:req.params.submissionId
        }
    })
    res.json({
        submission:response
    })
})




app.listen(3001,()=>{
    console.log("Server Running on Port 3001")
})