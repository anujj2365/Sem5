export default function Loader() {
  return (
    <div className="loader-container">
      <div className="loader-content">
        <div className="loader-spinner">
          <div className="loader-ring"></div>
          <div className="loader-ring-2"></div>
          <div className="loader-ring-3"></div>
        </div>
        <div className="loader-text">
          <h3 className="loader-title">Processing Document</h3>
          <p className="loader-description">AI is analyzing your document and performing multiple operations:</p>
          <div className="loader-operations">
            <div className="loader-operation">
              <div className="loader-operation-dot blue"></div>
              <p className="loader-operation-text">Scanning text</p>
            </div>
            <div className="loader-operation">
              <div className="loader-operation-dot green"></div>
              <p className="loader-operation-text">Translating</p>
            </div>
            <div className="loader-operation">
              <div className="loader-operation-dot purple"></div>
              <p className="loader-operation-text">Summarizing</p>
            </div>
            <div className="loader-operation">
              <div className="loader-operation-dot orange"></div>
              <p className="loader-operation-text">Extracting</p>
            </div>
          </div>
        </div>
        <div className="loader-bouncing-dots">
          <div className="loader-bouncing-dot"></div>
          <div className="loader-bouncing-dot"></div>
          <div className="loader-bouncing-dot"></div>
        </div>
      </div>
    </div>
  );
}


