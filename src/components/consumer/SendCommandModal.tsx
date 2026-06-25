import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Send, X } from "lucide-react";

interface SendCommandModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meterNumber: string;
}

type CommandType = "Read" | "DLMS Operation";

const READ_COMMAND_TYPES = [
  "P_READ_INSTANT",
  "P_READ_LOAD", 
  "P_READ_BILLING",
  "P_READ_EVENT",
  "P_READ_MIDNIGHT",
  "P_READ_NAMEPLATE"
];

const DLMS_COMMAND_TYPES = [
  "GET_CONNECT_STATE",
  "GET_BILLING_DATA",
  "GET_LOAD_PROFILE",
  "GET_EVENT_LOG"
];


export function SendCommandModal({ 
  open, 
  onOpenChange, 
  meterNumber 
}: SendCommandModalProps) {
  const [command, setCommand] = useState<CommandType>("Read");
  const [fallback, setFallback] = useState(false);
  const [retry, setRetry] = useState(0);
  const [timeoutMinutes, setTimeoutMinutes] = useState(5);
  const [commandType, setCommandType] = useState("");

  const handleSend = () => {
    // In production, this would send the command to the meter
    console.log("Sending command:", {
      meterNumber,
      command,
      fallback,
      retry,
      timeoutMinutes,
      commandType
    });
    
    // Close modal after sending
    onOpenChange(false);
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  const commandTypeOptions = command === "Read" ? READ_COMMAND_TYPES : DLMS_COMMAND_TYPES;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="w-5 h-5 text-primary" />
            Send Command
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            Meter: {meterNumber}
          </p>
        </DialogHeader>

        <div className="space-y-5 py-4">
          {/* Command Select */}
          <div className="space-y-2">
            <Label htmlFor="command">Command *</Label>
            <Select 
              value={command} 
              onValueChange={(value) => {
                setCommand(value as CommandType);
                setCommandType(""); // Reset command type when command changes
              }}
            >
              <SelectTrigger id="command">
                <SelectValue placeholder="Select command" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Read">Read</SelectItem>
                <SelectItem value="DLMS Operation">DLMS Operation</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Fallback Checkbox */}
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="fallback" 
              checked={fallback}
              onCheckedChange={(checked) => setFallback(checked === true)}
            />
            <Label htmlFor="fallback" className="font-normal cursor-pointer">
              Fallback
            </Label>
          </div>

          {/* Retry Input */}
          <div className="space-y-2">
            <Label htmlFor="retry">Retry</Label>
            <Input 
              id="retry"
              type="number"
              min={0}
              max={10}
              value={retry}
              onChange={(e) => setRetry(parseInt(e.target.value) || 0)}
              className="w-24"
            />
          </div>

          {/* Timeout Minutes Input */}
          <div className="space-y-2">
            <Label htmlFor="timeout">TimeoutMinutes *</Label>
            <Input 
              id="timeout"
              type="number"
              min={1}
              max={60}
              value={timeoutMinutes}
              onChange={(e) => setTimeoutMinutes(parseInt(e.target.value) || 5)}
              className="w-24"
              required
            />
          </div>

          {/* Command Type Select */}
          <div className="space-y-2">
            <Label htmlFor="commandType">Command Type *</Label>
            <Select value={commandType} onValueChange={setCommandType}>
              <SelectTrigger id="commandType">
                <SelectValue placeholder="Select command type" />
              </SelectTrigger>
              <SelectContent>
                {commandTypeOptions.map((type) => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button variant="outline" onClick={handleCancel}>
            <X className="w-4 h-4 mr-2" />
            Cancel
          </Button>
          <Button onClick={handleSend} disabled={!commandType}>
            <Send className="w-4 h-4 mr-2" />
            Send
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}