import { useEffect, useRef, useState } from "react";
import { RefreshCcw } from "lucide-react";
import { Button } from "./button";

export function Captcha({ onVerify }) {
  const canvasRef = useRef(null);
  const [captchaText, setCaptchaText] = useState("");
  const [userInput, setUserInput] = useState("");
  const [isValid, setIsValid] = useState(false);

  const generateCaptcha = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    let text = "";
    for (let i = 0; i < 6; i++) {
        text += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCaptchaText(text);
    drawCaptcha(text);
    setUserInput("");
    setIsValid(false);
    onVerify(false); // Reset parent state
  };

  const drawCaptcha = (text) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Background noise
    ctx.fillStyle = "#f3f4f6";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw lines
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = `rgba(${Math.random()*255}, ${Math.random()*255}, ${Math.random()*255}, 0.5)`;
      ctx.beginPath();
      ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
      ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
      ctx.stroke();
    }

    // Draw text
    ctx.font = "bold 24px Arial";
    ctx.fillStyle = "#374151";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";

    // Draw characters with slight rotation
    for (let i = 0; i < text.length; i++) {
      ctx.save();
      ctx.translate(20 + i * 20, canvas.height / 2);
      ctx.rotate((Math.random() - 0.5) * 0.4);
      ctx.fillText(text[i], 0, 0);
      ctx.restore();
    }
  };

  useEffect(() => {
    generateCaptcha();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setUserInput(val);
    const valid = val.toLowerCase() === captchaText.toLowerCase();
    setIsValid(valid);
    onVerify(valid);
  };

  return (
    <div className="flex flex-col space-y-2">
      <div className="flex items-center space-x-2">
        <canvas 
            ref={canvasRef} 
            width="150" 
            height="40" 
            className="border border-slate-300 rounded"
        />
        <Button 
            type="button" 
            variant="outline" 
            size="icon" 
            onClick={generateCaptcha}
            title="Đổi mã khác"
            className="flex-shrink-0"
        >
          <RefreshCcw className="h-4 w-4" />
        </Button>
      </div>
      <input 
        type="text" 
        value={userInput} 
        onChange={handleInputChange} 
        placeholder="Nhập mã Captcha" 
        className={`flex h-10 w-full rounded-md border text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 px-3 py-2 ${isValid ? "border-green-500 bg-green-50" : "border-slate-300"}`}
      />
    </div>
  );
}
