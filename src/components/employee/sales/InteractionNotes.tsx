import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MessageSquare, Send } from "lucide-react";
import { getInteractionNotes, addInteractionNote, type InteractionNote } from "@/lib/salesMockData";
import { format } from "date-fns";

interface Props {
  customerId: string;
}

const InteractionNotes = ({ customerId }: Props) => {
  const [notes, setNotes] = useState<InteractionNote[]>(() => getInteractionNotes(customerId));
  const [text, setText] = useState("");

  const handleAdd = () => {
    if (!text.trim()) return;
    const note = addInteractionNote({
      customerId,
      employeeId: "EMP-S01",
      employeeName: "Rajesh Kumar",
      text: text.trim(),
    });
    setNotes(prev => [note, ...prev]);
    setText("");
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-secondary" /> Interaction Notes
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Textarea
            placeholder="Add a note..."
            value={text}
            onChange={e => setText(e.target.value)}
            className="min-h-[60px] text-sm"
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleAdd(); } }}
          />
          <Button size="icon" onClick={handleAdd} disabled={!text.trim()} className="shrink-0">
            <Send className="w-4 h-4" />
          </Button>
        </div>

        {notes.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No notes yet. Add one above.</p>
        ) : (
          <div className="space-y-3 max-h-[300px] overflow-y-auto">
            {notes.map(note => (
              <div key={note.id} className="p-3 rounded-lg bg-muted/30 border border-border/40">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-foreground">{note.employeeName}</span>
                  <span className="text-[10px] text-muted-foreground">{format(new Date(note.timestamp), "dd MMM yyyy · h:mm a")}</span>
                </div>
                <p className="text-sm text-muted-foreground">{note.text}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default InteractionNotes;
