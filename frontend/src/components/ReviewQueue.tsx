import { useReviewQueue } from "../api/hooks";
import type { Message } from "../api/types";

const languageNames = new Intl.DisplayNames(["en"], { type: "language" });

function languageName(code: string) {
  try {
    return languageNames.of(code) ?? code;
  } catch {
    return code; // not a valid language code, so show it as it came
  }
}

function ReviewQueue({ campaignId }: { campaignId: number }) {
  const { data, isLoading, error, refetch } = useReviewQueue(campaignId);

  if (isLoading) return <p role="status">Loading messages…</p>;

  if (error) {
    return (
      <div className="notice" role="alert">
        <p>Couldn't load the review queue: {error.message}</p>
        <button type="button" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    );
  }

  const messages = data?.items ?? [];

  return (
    <section aria-labelledby="queue-heading">
      <h2 id="queue-heading">Review queue ({messages.length})</h2>
      {messages.length === 0 ? (
        <p className="notice">No messages are waiting for review.</p>
      ) : (
        <ul className="queue">
          {messages.map((message) => (
            <QueueItem key={message.id} message={message} />
          ))}
        </ul>
      )}
    </section>
  );
}

function QueueItem({ message }: { message: Message }) {
  const isForeign = message.original_language !== message.target_language;

  return (
    <li className="queue-item">
      <div className="queue-item-header">
        <strong>{message.donor_name}</strong>
        <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString()}</time>
      </div>

      <p>{message.translated_text ?? message.original_text}</p>

      {isForeign && message.translated_text !== null && (
        <p className="original" lang={message.original_language}>
          {message.original_text}
        </p>
      )}

      <div className="tags">
        <span className="tag">{languageName(message.original_language)}</span>
        {message.intent && <span className="tag">{message.intent}</span>}
        {message.sentiment && (
          <span className={`tag sentiment-${message.sentiment}`}>{message.sentiment}</span>
        )}
        {message.translated_text === null && <span className="tag warning">No translation</span>}
        {!message.draft_reply && <span className="tag warning">No draft</span>}
      </div>
    </li>
  );
}

export default ReviewQueue;
