import { cn } from "@/lib/utils";

interface FormFieldSkeletonProps {
  className?: string;
  type?: 'input' | 'select' | 'textarea' | 'label';
}

export function FormFieldSkeleton({ className, type = 'input' }: FormFieldSkeletonProps) {
  const baseClasses = "skeleton-field animate-pulse";
  
  switch (type) {
    case 'label':
      return (
        <div className={cn(baseClasses, "h-4 w-24 mb-2", className)} />
      );
    case 'select':
      return (
        <div className={cn(baseClasses, "h-10 w-full rounded-lg", className)} />
      );
    case 'textarea':
      return (
        <div className={cn(baseClasses, "h-24 w-full rounded-lg", className)} />
      );
    case 'input':
    default:
      return (
        <div className={cn(baseClasses, "h-10 w-full rounded-lg", className)} />
      );
  }
}

interface FormGroupSkeletonProps {
  className?: string;
  showLabel?: boolean;
  type?: 'input' | 'select' | 'textarea';
}

export function FormGroupSkeleton({ className, showLabel = true, type = 'input' }: FormGroupSkeletonProps) {
  return (
    <div className={cn("space-y-2", className)}>
      {showLabel && <FormFieldSkeleton type="label" />}
      <FormFieldSkeleton type={type} />
    </div>
  );
}

interface ConnectionDetailsSkeletonProps {
  className?: string;
}

export function ConnectionDetailsSkeleton({ className }: ConnectionDetailsSkeletonProps) {
  return (
    <div className={cn("space-y-6", className)}>
      {/* State & DISCOM Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormGroupSkeleton type="select" />
        <FormGroupSkeleton type="select" />
      </div>
      
      {/* Autofill Button Skeleton */}
      <div className="skeleton-field h-12 w-full rounded-lg" />
      
      {/* Factory Identity Section */}
      <div className="space-y-4">
        <FormFieldSkeleton type="label" className="w-32" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormGroupSkeleton />
          <FormGroupSkeleton type="select" />
        </div>
      </div>
      
      {/* Address Section */}
      <div className="space-y-4">
        <FormFieldSkeleton type="label" className="w-20" />
        <FormGroupSkeleton />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormGroupSkeleton />
          <FormGroupSkeleton />
          <FormGroupSkeleton />
        </div>
      </div>
      
      {/* Connection Details */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <FormGroupSkeleton type="select" />
        <FormGroupSkeleton />
        <FormGroupSkeleton />
      </div>
      
      {/* Contact Details */}
      <div className="space-y-4">
        <FormFieldSkeleton type="label" className="w-28" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormGroupSkeleton />
          <FormGroupSkeleton />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormGroupSkeleton />
          <FormGroupSkeleton />
        </div>
      </div>
    </div>
  );
}
