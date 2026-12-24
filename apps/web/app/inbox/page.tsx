// Placeholder inbox UI with static data. Next step: load conversations from
// Supabase and subscribe to Realtime changes on `messages`.
const conversations = [
  { id: "1", name: "Aisha Khan", channel: "widget", preview: "Do you ship to Dubai?", status: "bot" },
  { id: "2", name: "Rahul Mehta", channel: "telegram", preview: "I need to change my order", status: "open" },
  { id: "3", name: "Sara Levi", channel: "email", preview: "Thanks, that worked!", status: "closed" },
];

const statusStyle: Record<string, string> = {
  bot: "bg-blue-100 text-blue-700",
  open: "bg-amber-100 text-amber-700",
  closed: "bg-neutral-100 text-neutral-600",
};

export default function InboxPage() {
  return (
    <div className="flex h-screen">
      <aside className="w-80 border-r border-neutral-200">
        <div className="border-b border-neutral-200 p-4">
          <h1 className="text-lg font-semibold">Inbox</h1>
        </div>
        <ul>
          {conversations.map((c) => (
            <li key={c.id} className="cursor-pointer border-b border-neutral-100 p-4 hover:bg-blue-50">
              <div className="flex items-center justify-between">
                <span className="font-medium">{c.name}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs ${statusStyle[c.status]}`}>{c.status}</span>
              </div>
              <p className="mt-1 truncate text-sm text-neutral-500">
                <span className="mr-1 text-xs uppercase text-neutral-400">{c.channel}</span>
                {c.preview}
              </p>
            </li>
          ))}
        </ul>
      </aside>
      <section className="flex flex-1 items-center justify-center bg-neutral-50 text-neutral-400">
        Select a conversation
      </section>
    </div>
  );
}
