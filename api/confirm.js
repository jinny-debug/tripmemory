const PLAN_AMOUNTS={"trip-pass":9900};

module.exports=async function handler(req,res){
  if(req.method!=="POST")return res.status(405).json({message:"Method Not Allowed"});
  const {paymentKey,orderId,amount}=req.body||{};
  const planId=typeof orderId==="string"&&orderId.startsWith("trip-pass-")?"trip-pass":null;
  const expectedAmount=planId?PLAN_AMOUNTS[planId]:null;
  if(!paymentKey||!orderId||!Number.isInteger(amount)||amount!==expectedAmount){
    return res.status(400).json({message:"주문 정보 또는 결제 금액이 올바르지 않습니다."});
  }
  const secretKey=process.env.TOSS_SECRET_KEY;
  if(!secretKey){
    return res.status(503).json({message:"토스페이먼츠 서버 키가 아직 설정되지 않았습니다."});
  }
  const authorization="Basic "+Buffer.from(secretKey+":").toString("base64");
  try{
    const response=await fetch("https://api.tosspayments.com/v1/payments/confirm",{
      method:"POST",
      headers:{Authorization:authorization,"Content-Type":"application/json","Idempotency-Key":orderId},
      body:JSON.stringify({paymentKey,orderId,amount:expectedAmount})
    });
    const data=await response.json();
    return res.status(response.status).json(data);
  }catch(error){
    return res.status(502).json({message:"결제 승인 서버에 연결하지 못했습니다."});
  }
};
