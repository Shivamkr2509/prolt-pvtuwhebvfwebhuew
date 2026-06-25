import { useState, useEffect } from 'react';
import {
  Plus,
  Minus,
  History,
  CreditCard,
  RefreshCw,
  Users,
  Wallet,
  IndianRupee,
  Calendar,
  FileText,
  ChevronRight,
  Search,
  AlertCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface ConsumerCredit {
  id: string;
  consumer_id: string;
  consumer_name: string;
  current_balance: number;
  credit_limit: number;
  daily_consumption_estimate: number;
  days_of_balance_remaining: number | null;
  last_payment_date: string | null;
  status: string | null;
  created_at: string;
}

interface PaymentHistory {
  id: string;
  consumer_credit_id: string;
  amount: number;
  payment_date: string;
  payment_method: string | null;
  reference_number: string | null;
  invoice_number: string | null;
  notes: string | null;
  status: string | null;
}

export function CreditBalanceManager() {
  const { toast } = useToast();
  const [consumers, setConsumers] = useState<ConsumerCredit[]>([]);
  const [selectedConsumer, setSelectedConsumer] = useState<ConsumerCredit | null>(null);
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Dialog states
  const [showAddCreditDialog, setShowAddCreditDialog] = useState(false);
  const [showDeductDialog, setShowDeductDialog] = useState(false);
  const [showNewConsumerDialog, setShowNewConsumerDialog] = useState(false);
  
  // Form states
  const [creditAmount, setCreditAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [newConsumer, setNewConsumer] = useState({
    consumer_id: '',
    consumer_name: '',
    credit_limit: '',
    daily_consumption_estimate: '',
  });

  useEffect(() => {
    fetchConsumers();
  }, []);

  useEffect(() => {
    if (selectedConsumer) {
      fetchPaymentHistory(selectedConsumer.id);
    }
  }, [selectedConsumer]);

  const fetchConsumers = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('consumer_credits')
      .select('*')
      .order('consumer_name');

    if (error) {
      console.error('Error fetching consumers:', error);
      toast({ title: 'Error', description: 'Failed to load consumers', variant: 'destructive' });
    } else {
      setConsumers(data || []);
    }
    setIsLoading(false);
  };

  const fetchPaymentHistory = async (consumerId: string) => {
    const { data, error } = await supabase
      .from('payment_history')
      .select('*')
      .eq('consumer_credit_id', consumerId)
      .order('payment_date', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Error fetching payment history:', error);
    } else {
      setPaymentHistory(data || []);
    }
  };

  const handleAddCredit = async () => {
    if (!selectedConsumer || !creditAmount) return;
    
    const amount = parseFloat(creditAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({ title: 'Invalid amount', variant: 'destructive' });
      return;
    }

    const newBalance = selectedConsumer.current_balance + amount;
    const daysRemaining = selectedConsumer.daily_consumption_estimate > 0 
      ? Math.floor(newBalance / selectedConsumer.daily_consumption_estimate)
      : null;

    // Update consumer balance
    const { error: updateError } = await supabase
      .from('consumer_credits')
      .update({
        current_balance: newBalance,
        days_of_balance_remaining: daysRemaining,
        last_payment_date: new Date().toISOString(),
        status: 'active',
      })
      .eq('id', selectedConsumer.id);

    if (updateError) {
      toast({ title: 'Error', description: 'Failed to add credit', variant: 'destructive' });
      return;
    }

    // Record payment history
    const { error: historyError } = await supabase
      .from('payment_history')
      .insert({
        consumer_credit_id: selectedConsumer.id,
        amount,
        payment_method: paymentMethod,
        reference_number: referenceNumber || null,
        notes: notes || null,
        status: 'paid',
      });

    if (historyError) {
      console.error('Error recording payment:', historyError);
    }

    toast({ title: 'Credit Added', description: `₹${amount.toLocaleString()} added to ${selectedConsumer.consumer_name}` });
    setShowAddCreditDialog(false);
    resetForm();
    fetchConsumers();
    fetchPaymentHistory(selectedConsumer.id);
  };

  const handleDeductCredit = async () => {
    if (!selectedConsumer || !creditAmount) return;
    
    const amount = parseFloat(creditAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({ title: 'Invalid amount', variant: 'destructive' });
      return;
    }

    const newBalance = selectedConsumer.current_balance - amount;
    const daysRemaining = selectedConsumer.daily_consumption_estimate > 0 
      ? Math.floor(Math.max(0, newBalance) / selectedConsumer.daily_consumption_estimate)
      : null;
    const status = newBalance < selectedConsumer.daily_consumption_estimate ? 'insufficient_balance' : 'active';

    const { error } = await supabase
      .from('consumer_credits')
      .update({
        current_balance: Math.max(0, newBalance),
        days_of_balance_remaining: daysRemaining,
        status,
      })
      .eq('id', selectedConsumer.id);

    if (error) {
      toast({ title: 'Error', description: 'Failed to deduct credit', variant: 'destructive' });
      return;
    }

    toast({ title: 'Credit Deducted', description: `₹${amount.toLocaleString()} deducted from ${selectedConsumer.consumer_name}` });
    setShowDeductDialog(false);
    resetForm();
    fetchConsumers();
  };

  const handleAddConsumer = async () => {
    if (!newConsumer.consumer_id || !newConsumer.consumer_name || !newConsumer.credit_limit) {
      toast({ title: 'Please fill required fields', variant: 'destructive' });
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast({ title: 'Not signed in', variant: 'destructive' });
      return;
    }

    const { error } = await supabase.from('consumer_credits').insert({
      consumer_id: newConsumer.consumer_id,
      consumer_name: newConsumer.consumer_name,
      credit_limit: parseFloat(newConsumer.credit_limit),
      daily_consumption_estimate: parseFloat(newConsumer.daily_consumption_estimate) || 0,
      current_balance: 0,
      status: 'active',
      trader_id: user.id,
    });

    if (error) {
      toast({ title: 'Error', description: 'Failed to add consumer', variant: 'destructive' });
      return;
    }

    toast({ title: 'Consumer Added', description: `${newConsumer.consumer_name} added successfully` });
    setShowNewConsumerDialog(false);
    setNewConsumer({ consumer_id: '', consumer_name: '', credit_limit: '', daily_consumption_estimate: '' });
    fetchConsumers();
  };

  const resetForm = () => {
    setCreditAmount('');
    setPaymentMethod('bank_transfer');
    setReferenceNumber('');
    setNotes('');
  };

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value.toLocaleString()}`;
  };

  const getStatusColor = (status: string | null) => {
    switch (status) {
      case 'active': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'insufficient_balance': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'suspended': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const filteredConsumers = consumers.filter(c =>
    c.consumer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.consumer_id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalBalance = consumers.reduce((sum, c) => sum + c.current_balance, 0);
  const criticalCount = consumers.filter(c => (c.days_of_balance_remaining ?? 0) <= 1).length;

  return (
    <Card className="bg-card/80 backdrop-blur-xl border-border">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cockpit-profit/10 border border-cockpit-profit/30">
              <Wallet className="w-5 h-5 text-cockpit-profit" />
            </div>
            <div>
              <CardTitle className="text-lg font-semibold text-foreground">Credit Balance Manager</CardTitle>
              <p className="text-xs text-muted-foreground">Manage consumer credits and payments</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={fetchConsumers}
              className="border-border text-muted-foreground hover:text-foreground"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              onClick={() => setShowNewConsumerDialog(true)}
              className="bg-cockpit-profit text-black hover:bg-cockpit-profit/90"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Consumer
            </Button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4 mt-4">
          <div className="p-3 rounded-lg bg-muted border border-border">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <Users className="w-3.5 h-3.5" />
              Total Consumers
            </div>
            <p className="text-xl font-bold text-foreground">{consumers.length}</p>
          </div>
          <div className="p-3 rounded-lg bg-muted border border-border">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <IndianRupee className="w-3.5 h-3.5" />
              Total Balance
            </div>
            <p className="text-xl font-bold text-cockpit-profit">{formatCurrency(totalBalance)}</p>
          </div>
          <div className="p-3 rounded-lg bg-muted border border-border">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <AlertCircle className="w-3.5 h-3.5" />
              Critical Balance
            </div>
            <p className="text-xl font-bold text-destructive">{criticalCount}</p>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs defaultValue="consumers" className="space-y-4">
          <TabsList className="bg-muted border border-border">
            <TabsTrigger value="consumers">Consumers</TabsTrigger>
            <TabsTrigger value="history">Payment History</TabsTrigger>
          </TabsList>

          <TabsContent value="consumers" className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search consumers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-muted border-border text-foreground"
              />
            </div>

            {/* Consumer List */}
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">Loading...</div>
              ) : filteredConsumers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {searchQuery ? 'No consumers found' : 'No consumers added yet'}
                </div>
              ) : (
                filteredConsumers.map((consumer) => (
                  <div
                    key={consumer.id}
                    onClick={() => setSelectedConsumer(consumer)}
                    className={cn(
                      "p-4 rounded-lg border cursor-pointer transition-all",
                      selectedConsumer?.id === consumer.id
                        ? "bg-cockpit-profit/10 border-cockpit-profit/30"
                        : "bg-muted border-border hover:border-cockpit-profit/20"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-foreground">{consumer.consumer_name}</p>
                        <p className="text-xs text-muted-foreground">ID: {consumer.consumer_id}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-cockpit-profit">{formatCurrency(consumer.current_balance)}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className={getStatusColor(consumer.status)}>
                            {consumer.status?.replace('_', ' ') || 'unknown'}
                          </Badge>
                          {consumer.days_of_balance_remaining !== null && (
                            <span className={cn(
                              "text-xs",
                              consumer.days_of_balance_remaining <= 1 ? "text-destructive" : "text-muted-foreground"
                            )}>
                              {consumer.days_of_balance_remaining}d left
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {selectedConsumer?.id === consumer.id && (
                      <div className="mt-4 pt-4 border-t border-border flex gap-2">
                        <Button
                          size="sm"
                          onClick={(e) => { e.stopPropagation(); setShowAddCreditDialog(true); }}
                          className="bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/30"
                        >
                          <Plus className="w-3.5 h-3.5 mr-1" />
                          Add Credit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => { e.stopPropagation(); setShowDeductDialog(true); }}
                          className="border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
                        >
                          <Minus className="w-3.5 h-3.5 mr-1" />
                          Deduct
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={(e) => { e.stopPropagation(); fetchPaymentHistory(consumer.id); }}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <History className="w-3.5 h-3.5 mr-1" />
                          History
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="history">
            {selectedConsumer ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Showing history for <span className="text-foreground font-medium">{selectedConsumer.consumer_name}</span>
                  </p>
                </div>
                
                {paymentHistory.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No payment history found</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border">
                        <TableHead className="text-muted-foreground">Date</TableHead>
                        <TableHead className="text-muted-foreground">Amount</TableHead>
                        <TableHead className="text-muted-foreground">Method</TableHead>
                        <TableHead className="text-muted-foreground">Reference</TableHead>
                        <TableHead className="text-muted-foreground">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paymentHistory.map((payment) => (
                        <TableRow key={payment.id} className="border-border">
                          <TableCell className="text-foreground">
                            {new Date(payment.payment_date).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-cockpit-profit font-medium">
                            {formatCurrency(payment.amount)}
                          </TableCell>
                          <TableCell className="text-muted-foreground capitalize">
                            {payment.payment_method?.replace('_', ' ') || '-'}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {payment.reference_number || '-'}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                              {payment.status || 'paid'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Select a consumer to view payment history
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>

      {/* Add Credit Dialog */}
      <Dialog open={showAddCreditDialog} onOpenChange={setShowAddCreditDialog}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">Add Credit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-muted-foreground">Consumer</Label>
              <p className="text-foreground font-medium">{selectedConsumer?.consumer_name}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Amount (₹)</Label>
              <Input
                type="number"
                value={creditAmount}
                onChange={(e) => setCreditAmount(e.target.value)}
                placeholder="Enter amount"
                className="bg-muted border-border text-foreground"
              />
            </div>
            <div>
              <Label className="text-muted-foreground">Payment Method</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger className="bg-muted border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="upi">UPI</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-muted-foreground">Reference Number</Label>
              <Input
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="Transaction/Cheque number"
                className="bg-muted border-border text-foreground"
              />
            </div>
            <div>
              <Label className="text-muted-foreground">Notes</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes"
                className="bg-muted border-border text-foreground"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddCreditDialog(false)} className="border-border">
              Cancel
            </Button>
            <Button onClick={handleAddCredit} className="bg-cockpit-profit text-black hover:bg-cockpit-profit/90">
              Add Credit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deduct Credit Dialog */}
      <Dialog open={showDeductDialog} onOpenChange={setShowDeductDialog}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">Deduct Credit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-muted-foreground">Consumer</Label>
              <p className="text-foreground font-medium">{selectedConsumer?.consumer_name}</p>
              <p className="text-sm text-muted-foreground">Current Balance: {formatCurrency(selectedConsumer?.current_balance || 0)}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Amount to Deduct (₹)</Label>
              <Input
                type="number"
                value={creditAmount}
                onChange={(e) => setCreditAmount(e.target.value)}
                placeholder="Enter amount"
                className="bg-muted border-border text-foreground"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeductDialog(false)} className="border-border">
              Cancel
            </Button>
            <Button onClick={handleDeductCredit} className="bg-amber-500 text-black hover:bg-amber-500/90">
              Deduct Credit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Consumer Dialog */}
      <Dialog open={showNewConsumerDialog} onOpenChange={setShowNewConsumerDialog}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">Add New Consumer</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-muted-foreground">Consumer ID *</Label>
              <Input
                value={newConsumer.consumer_id}
                onChange={(e) => setNewConsumer({ ...newConsumer, consumer_id: e.target.value })}
                placeholder="e.g., CUST001"
                className="bg-muted border-border text-foreground"
              />
            </div>
            <div>
              <Label className="text-muted-foreground">Consumer Name *</Label>
              <Input
                value={newConsumer.consumer_name}
                onChange={(e) => setNewConsumer({ ...newConsumer, consumer_name: e.target.value })}
                placeholder="Full name"
                className="bg-muted border-border text-foreground"
              />
            </div>
            <div>
              <Label className="text-muted-foreground">Credit Limit (₹) *</Label>
              <Input
                type="number"
                value={newConsumer.credit_limit}
                onChange={(e) => setNewConsumer({ ...newConsumer, credit_limit: e.target.value })}
                placeholder="Maximum credit allowed"
                className="bg-muted border-border text-foreground"
              />
            </div>
            <div>
              <Label className="text-muted-foreground">Daily Consumption Estimate (₹)</Label>
              <Input
                type="number"
                value={newConsumer.daily_consumption_estimate}
                onChange={(e) => setNewConsumer({ ...newConsumer, daily_consumption_estimate: e.target.value })}
                placeholder="Estimated daily consumption"
                className="bg-muted border-border text-foreground"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewConsumerDialog(false)} className="border-border">
              Cancel
            </Button>
            <Button onClick={handleAddConsumer} className="bg-cockpit-profit text-black hover:bg-cockpit-profit/90">
              Add Consumer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}