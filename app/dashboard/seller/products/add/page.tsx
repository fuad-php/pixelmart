"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DashboardHeading } from "@/components/dashboard/page-heading";
import { ProductForm } from "@/components/seller/product-form";
import { buttonVariants } from "@/components/ui/button";

export default function SellerAddProductPage() {
  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Add a new product"
        description="Tell buyers what they're getting, upload the files and submit your listing. An admin reviews every new product before it goes live."
        actions={
          <Link href="/dashboard/seller/products" className={buttonVariants({ variant: "ghost", size: "md" })}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to products
          </Link>
        }
      />
      <ProductForm mode="create" />
    </div>
  );
}
