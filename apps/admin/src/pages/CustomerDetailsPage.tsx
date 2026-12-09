import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { customerService } from '../services'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { cn } from '../utils/cn'
import { useState } from 'react'

export function CustomerDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const customerId = parseInt(id!, 10)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [selectedAction, setSelectedAction] = useState<'suspend' | 'reactivate' | null>(null)

  const { data: customer, isLoading, error } = useQuery({
    queryKey: ['customer', customerId],
    queryFn: () => customerService.get(customerId),
    enabled: !!customerId,
  })

  const suspendMutation = useMutation({
    mutationFn: () => customerService.suspend(customerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', customerId] })
      queryClient.invalidateQueries({ queryKey: ['customers'] })
      setSelectedAction(null)
      navigate('/customers')
    },
  })

  const reactivateMutation = useMutation({
    mutationFn: () => customerService.reactivate(customerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', customerId] })
      queryClient.invalidateQueries({ queryKey: ['customers'] })
      setSelectedAction(null)
      navigate('/customers')
    },
  })

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <LoadingIndicator label="Loading customer..." />
      </div>
    )
  }

  if (error || !customer) {
    return (
      <Card className="text-center py-10">
        <p className="text-destructive">
          Customer not found or failed to load.
        </p>
        <Button
          variant="secondary"
          onClick={() => navigate('/customers')}
        >
          Back to Customers
        </Button>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            {customer.name}
          </h1>
          <p className="text-muted">{customer.email}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/customers">
            <Button variant="ghost">Back to List</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-lg font-bold text-foreground mb-4">Account Information</h2>
          <dl className="space-y-3">
            <div className="flex justify-between">
              <dt className="text-muted">Role</dt>
              <dd className="text-foreground">{customer.role}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Account Status</dt>
              <dd
                className={cn(
                  'text-xs font-medium border rounded-control px-2 py-1',
                  customer.account_status === 'suspended'
                    ? 'bg-destructive/10 text-destructive border-destructive/20'
                    : 'bg-success/10 text-success border-success/20',
                )}
              >
                {customer.account_status.replace('_', ' ')}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Registered</dt>
              <dd className="text-foreground">
                {new Date(customer.created_at).toLocaleDateString()}
              </dd>
            </div>
            {customer.email_verified_at && (
              <div className="flex justify-between">
                <dt className="text-muted">Email Verified</dt>
                <dd className="text-foreground">
                  {new Date(customer.email_verified_at).toLocaleDateString()}
                </dd>
              </div>
            )}
            {customer.suspended_at && (
              <div className="flex justify-between">
                <dt className="text-muted">Suspended At</dt>
                <dd className="text-foreground">
                  {new Date(customer.suspended_at).toLocaleString()}
                </dd>
              </div>
            )}
          </dl>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-foreground mb-4">Account Actions</h2>
          {customer.account_status === 'suspended' ? (
            <>
              <p className="text-muted mb-4">
                This account is currently suspended and cannot access protected
                customer functionality.
              </p>
              <Button
                variant="primary"
                onClick={() => setSelectedAction('reactivate')}
                className="w-full"
              >
                Reactivate Account
              </Button>
            </>
          ) : (
            <>
              <p className="text-muted mb-4">
                Suspending this account will prevent the customer from accessing
                protected customer functionality.
              </p>
              <Button
                variant="danger"
                onClick={() => setSelectedAction('suspend')}
                className="w-full"
              >
                Suspend Account
              </Button>
            </>
          )}
        </Card>
      </div>

      {customer.recent_activity && customer.recent_activity.length > 0 && (
        <Card>
          <h2 className="text-lg font-bold text-foreground mb-4">Recent Activity</h2>
          <div className="space-y-3">
            {customer.recent_activity.map((activity, index) => (
              <div key={index} className="flex justify-between items-start border-b border-light-border pb-3 last:border-0">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {activity.action.replace('_', ' ')}
                  </p>
                  <p className="text-xs text-muted">
                    {activity.target_type} #{activity.target_id}
                  </p>
                </div>
                <p className="text-xs text-muted">
                  {activity.created_at ? new Date(activity.created_at).toLocaleString() : '-'}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <ConfirmDialog
        isOpen={!!selectedAction}
        onClose={() => setSelectedAction(null)}
        onConfirm={
          selectedAction === 'suspend' ? suspendMutation.mutate : reactivateMutation.mutate
        }
        title={
          selectedAction === 'suspend'
            ? 'Suspend Customer Account'
            : 'Reactivate Customer Account'
        }
        description={
          selectedAction === 'suspend'
            ? `Are you sure you want to suspend "${customer.name}"? They will not be able to access protected customer functionality.`
            : `Are you sure you want to reactivate "${customer.name}"? They will regain access to protected customer functionality.`
        }
        confirmLabel={
          selectedAction === 'suspend' ? 'Suspend Account' : 'Reactivate Account'
        }
        cancelLabel="Cancel"
        confirmVariant={selectedAction === 'suspend' ? 'danger' : 'primary'}
      />
    </div>
  )
}
