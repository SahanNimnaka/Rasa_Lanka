import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { customerService } from '../services'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import type { Customer } from '../types/admin'
import { cn } from '../utils/cn'

const STATUS_BADGE_STYLES: Record<string, string> = {
  active: 'bg-success/10 text-success border-success/20',
  suspended: 'bg-destructive/10 text-destructive border-destructive/20',
  pending_deletion: 'bg-warning/10 text-warning border-warning/20',
}

export function CustomerListingPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'active' | 'suspended' | 'pending_deletion' | ''>('')
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [dialogAction, setDialogAction] = useState<'suspend' | 'reactivate' | null>(null)

  const queryClient = useQueryClient()

  const { data, isLoading, error } = useQuery({
    queryKey: ['customers', search, statusFilter],
    queryFn: () =>
      customerService.list({
        search: search || undefined,
        account_status: statusFilter || undefined,
      }),
  })

  const suspendMutation = useMutation({
    mutationFn: (id: number) => customerService.suspend(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] })
      setSelectedCustomer(null)
      setDialogAction(null)
    },
  })

  const reactivateMutation = useMutation({
    mutationFn: (id: number) => customerService.reactivate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] })
      setSelectedCustomer(null)
      setDialogAction(null)
    },
  })

  const handleSuspend = () => {
    if (selectedCustomer?.id) {
      suspendMutation.mutate(selectedCustomer.id)
    }
  }

  const handleReactivate = () => {
    if (selectedCustomer?.id) {
      reactivateMutation.mutate(selectedCustomer.id)
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <LoadingIndicator label="Loading customers..." />
      </div>
    )
  }

  if (error) {
    return (
      <Card className="text-center py-10">
        <p className="text-destructive">Failed to load customers.</p>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </Card>
    )
  }

  const customers = data?.data ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Customers</h1>
        <p className="text-muted">Manage customer accounts</p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end sm:gap-4">
        <div className="relative w-full sm:w-80">
          <Input
            label="Search by name or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
          />
        </div>
        <div className="relative w-full sm:w-64">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'active' | 'suspended' | 'pending_deletion' | '')}
            className="flex h-11 w-full rounded-control border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="pending_deletion">Pending Deletion</option>
          </select>
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-border">
                <th className="pb-3 text-left text-sm font-medium text-muted">Name</th>
                <th className="pb-3 text-left text-sm font-medium text-muted">Email</th>
                <th className="pb-3 text-left text-sm font-medium text-muted">Registered</th>
                <th className="pb-3 text-left text-sm font-medium text-muted">Status</th>
                <th className="pb-3 text-right text-sm font-medium text-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr
                  key={customer.id}
                  className="border-b border-light-border hover:bg-accent/50 transition-colors"
                >
                  <td className="py-4">
                    <Link
                      to={`/customers/${customer.id}`}
                      className="text-terracotta hover:underline font-medium"
                    >
                      {customer.name}
                    </Link>
                  </td>
                  <td className="py-4 text-muted">{customer.email}</td>
                  <td className="py-4 text-muted">
                    {new Date(customer.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-4">
                    <span className={cn(
                      'inline-flex items-center gap-1 px-2 py-1 rounded-control text-xs font-medium border',
                      STATUS_BADGE_STYLES[customer.account_status] ||
                        'border-muted text-muted',
                    )}>
                      {customer.account_status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-4 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedCustomer(customer)
                        setDialogAction(
                          customer.account_status === 'suspended'
                            ? 'reactivate'
                            : 'suspend',
                        )
                      }}
                    >
                      {customer.account_status === 'suspended'
                        ? 'Reactivate'
                        : 'Suspend'}
                    </Button>
                  </td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted">
                    No customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={!!selectedCustomer && !!dialogAction}
        onClose={() => {
          setSelectedCustomer(null)
          setDialogAction(null)
        }}
        onConfirm={
          dialogAction === 'suspend' ? handleSuspend : handleReactivate
        }
        title={
          dialogAction === 'suspend'
            ? 'Suspend Customer Account'
            : 'Reactivate Customer Account'
        }
        description={
          dialogAction === 'suspend'
            ? `Are you sure you want to suspend "${selectedCustomer?.name}"? They will not be able to access protected customer functionality.`
            : `Are you sure you want to reactivate "${selectedCustomer?.name}"? They will regain access to protected customer functionality.`
        }
        confirmLabel={
          dialogAction === 'suspend' ? 'Suspend Account' : 'Reactivate Account'
        }
        cancelLabel="Cancel"
        confirmVariant={dialogAction === 'suspend' ? 'danger' : 'primary'}
      />
    </div>
  )
}
