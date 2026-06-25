import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, MessageSquare, AlertTriangle, CheckCircle2, Repeat2, ShieldAlert } from "lucide-react";
import { format } from "date-fns";
import type { ActionNote } from "@/lib/salesRBACData";

interface CustomerTimelineProps {
  notes: ActionNote[];
  className?: string;
}

const CustomerTimeline = ({ notes, className }: CustomerTimelineProps) => {
  if (notes.length === 0) {
    return (
      <Card className={className}>
        <CardContent className="p-6 text-center text-sm text-muted-foreground">
          No activity recorded yet
        </CardContent>
      </Card>
    );
  }

  const sortedNotes = [...notes].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const getNoteType = (note: ActionNote) => {
    if (note.id.startsWith("AN-REASSIGN")) return "reassignment";
    if (note.id.startsWith("AN-TAT")) return "tat_breach";
    if (note.toStage === "Active") return "onboarded";
    if (note.toStage === note.fromStage) return "escalation";
    return "stage_change";
  };

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">Activity Timeline</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-3 top-2 bottom-2 w-px bg-border" />

          <div className="space-y-4">
            {sortedNotes.map((note) => {
              const noteType = getNoteType(note);

              let iconColor: string;
              let Icon: typeof MessageSquare;

              switch (noteType) {
                case "reassignment":
                  iconColor = "text-blue-500 bg-blue-500/10";
                  Icon = Repeat2;
                  break;
                case "tat_breach":
                  iconColor = "text-amber-600 bg-amber-500/10";
                  Icon = ShieldAlert;
                  break;
                case "onboarded":
                  iconColor = "text-emerald-500 bg-emerald-500/10";
                  Icon = CheckCircle2;
                  break;
                case "escalation":
                  iconColor = "text-destructive bg-destructive/10";
                  Icon = AlertTriangle;
                  break;
                default:
                  iconColor = "text-blue-500 bg-blue-500/10";
                  Icon = MessageSquare;
              }

              return (
                <div key={note.id} className="relative pl-9">
                  {/* Dot */}
                  <div className={`absolute left-1 top-1 w-5 h-5 rounded-full flex items-center justify-center ${iconColor}`}>
                    <Icon className="w-3 h-3" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-medium text-foreground">{note.employeeName}</span>
                      {noteType === "reassignment" && (
                        <Badge className="bg-blue-500/15 text-blue-600 text-[9px]">Reassignment</Badge>
                      )}
                      {noteType === "tat_breach" && (
                        <Badge className="bg-amber-500/15 text-amber-600 text-[9px]">TAT Breach</Badge>
                      )}
                      <span className="text-[10px] text-muted-foreground">
                        {format(new Date(note.timestamp), "dd MMM yyyy · h:mm a")}
                      </span>
                    </div>

                    {note.fromStage !== note.toStage && (
                      <div className="flex items-center gap-1.5 text-xs">
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0">{note.fromStage}</Badge>
                        <ArrowRight className="w-3 h-3 text-muted-foreground" />
                        <Badge className="bg-secondary/15 text-secondary text-[10px] px-1.5 py-0">{note.toStage}</Badge>
                      </div>
                    )}

                    <p className="text-xs text-muted-foreground leading-relaxed">{note.note}</p>

                    {note.followUpDate && (
                      <p className="text-[10px] text-amber-600">Follow-up: {format(new Date(note.followUpDate), "dd MMM yyyy")}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CustomerTimeline;
