export default function LenderCForm() {
  return (
    <main className="demo-form-body">
      <form className="demo-form-shell">
        <header className="border-b border-[#d7deea] bg-[#7b3f2a] px-7 py-6 text-white">
          <p className="text-sm font-bold uppercase tracking-wide text-[#ffe0c7]">Lender C Mortgage Desk</p>
          <h1 className="mt-2 text-3xl font-black">Borrower Details</h1>
        </header>
        <div className="grid gap-4 p-7 md:grid-cols-2">
          <DemoInput label="Borrower first name" name="borrower_fname" />
          <DemoInput label="Borrower last name" name="borrower_lname" />
          <DemoInput label="Borrower email" name="borrower_email" type="email" />
          <DemoInput label="Borrower phone" name="borrower_phone" />
          <DemoInput label="Mailing address" name="mailing_addr" wide />
          <DemoInput label="Borrower DOB" name="borrower_dob" type="date" />
          <DemoSelect label="Work situation" name="work_situation" />
          <DemoInput label="Yearly income" name="income_yearly" type="number" />
        </div>
        <footer className="flex justify-end border-t border-[#d7deea] bg-[#f8fafc] px-7 py-5">
          <button className="rounded-md bg-[#7b3f2a] px-5 py-2.5 font-bold text-white" type="submit">
            Review borrower
          </button>
        </footer>
      </form>
    </main>
  );
}

function DemoInput({ label, name, type = "text", wide = false }: { label: string; name: string; type?: string; wide?: boolean }) {
  return (
    <label className={`field ${wide ? "md:col-span-2" : ""}`}>
      <span>{label}</span>
      <input id={name} name={name} type={type} placeholder={label} />
    </label>
  );
}

function DemoSelect({ label, name }: { label: string; name: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select id={name} name={name}>
        <option value="">Choose...</option>
        <option>Full-time employed</option>
        <option>Part-time employed</option>
        <option>Self-employed</option>
        <option>Unemployed</option>
        <option>Retired</option>
      </select>
    </label>
  );
}
