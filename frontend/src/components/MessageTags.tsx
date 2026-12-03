import type { Message } from "../api/types";
import { languageName } from "../language";

function MessageTags({ message }: { message: Message }) {
  return (
    <div className="tags">
      <span className="tag">{languageName(message.original_language)}</span>
      {message.intent && <span className="tag">{message.intent}</span>}
      {message.sentiment && (
        <span className={`tag sentiment-${message.sentiment}`}>{message.sentiment}</span>
      )}
      {message.translated_text === null && <span className="tag warning">No translation</span>}
      {!message.draft_reply && <span className="tag warning">No draft</span>}
    </div>
  );
}

export default MessageTags;
