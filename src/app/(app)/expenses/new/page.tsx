import { ExpenseForm } from "@/components/expense-form";
import { PageHeader } from "@/components/page-header";
import { requireProfile } from "@/lib/auth/dal";
import { todayInIndia } from "@/lib/format";

export const metadata = {
  title: "New expense",
};

export default async function NewExpensePage() {
  // The form's Server Action re-checks the profile; this guard also keeps the
  // page itself behind authentication.
  await requireProfile();

  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="New expense"
        description="Record a cost against the business. Expense dates use India Standard Time and amounts are stored in INR."
      />

      <ExpenseForm
        mode="create"
        defaults={{
          expense_date: todayInIndia(),
          category: "breakfast",
          custom_name: "",
          description: "",
          amount: "",
          notes: "",
        }}
      />
    </>
  );
}
