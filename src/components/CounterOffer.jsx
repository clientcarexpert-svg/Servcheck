import { motion } from "framer-motion";
import { MessageSquare, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function CounterOffer({ amount, reasoning, originalPrice, priceAverage }) {
  // Older records may contain the legacy 88% fallback, without any evidence.
  if (!amount || !reasoning || amount >= originalPrice || !priceAverage) return null;
  const counterAmount = Number(amount);
  const savings = Math.round((originalPrice - counterAmount) * 100) / 100;
  const script = `"Could you do the same work for $${counterAmount.toLocaleString("en-AU")} including GST, with the same parts and warranty? If not, could you explain the difference?"`;

  const copyScript = () => {
    navigator.clipboard.writeText(script);
    toast.success("Copied to clipboard");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4, duration: 0.4 }}
      className="rounded-2xl border-2 border-accent bg-accent/5 p-6 sm:p-8"
    >
      <div className="flex items-center gap-3 mb-5">
        <div className="h-10 w-10 rounded-xl bg-accent flex items-center justify-center">
          <MessageSquare className="h-5 w-5 text-accent-foreground" />
        </div>
        <div>
          <h3 className="font-heading font-bold text-lg">Your counter number</h3>
          <p className="text-sm text-muted-foreground">
            Say this with confidence
          </p>
        </div>
      </div>

      <div className="text-center py-6">
        <p className="font-heading text-5xl sm:text-6xl font-bold text-emerald-600">
          ${counterAmount.toLocaleString()}
        </p>
        {savings > 0 && (
          <p className="text-sm text-muted-foreground mt-2">
            That's{" "}
            <span className="font-semibold text-emerald-600">
              ${savings.toLocaleString()} less
            </span>{" "}
            than what you were quoted
          </p>
        )}
      </div>

      <div className="bg-card rounded-xl p-4 border border-border">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            What to say
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={copyScript}
            className="h-7 text-xs gap-1"
          >
            <Copy className="h-3 w-3" />
            Copy
          </Button>
        </div>
        <p className="text-sm italic text-foreground leading-relaxed">
          {script}
        </p>
      </div>

      {reasoning && (
        <p className="text-sm text-muted-foreground mt-4 leading-relaxed">
          {reasoning}
        </p>
      )}
    </motion.div>
  );
}