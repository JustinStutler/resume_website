// js/ui.js

import { escapeHtml, sanitizeHtml } from './chat/sanitize.js';
import { askAssistant } from './chat/questions.js';
import { buildRating } from './chat/rating.js';

let chatWindowRef, userInputRef, sendBtnRef, suggestionBtnsRef;
let appContextRef;
let lastUserMessageRef = null;

export function initUIElements(elements) {
    chatWindowRef = elements.chatWindow;
    userInputRef = elements.userInput;
    sendBtnRef = elements.sendBtn;
    suggestionBtnsRef = elements.suggestionBtns;
}

export function initAppContext(context) {
    appContextRef = context;
}

export function scrollMessageToTop(messageElement) {
    if (!messageElement || !chatWindowRef) return;
    const chatWindowRect = chatWindowRef.getBoundingClientRect();
    const messageRect = messageElement.getBoundingClientRect();
    const offsetFromTop = 8;
    const scrollBy = messageRect.top - chatWindowRect.top - offsetFromTop;
    chatWindowRef.scrollTo({
        top: chatWindowRef.scrollTop + scrollBy,
        behavior: 'smooth'
    });
}

export function scrollImageMessageIntoView(messageContainerElement, imageElement) {
    if (!messageContainerElement || !chatWindowRef) {
        console.warn("Cannot scroll image message: container or chat window not found.");
        if (chatWindowRef) chatWindowRef.scrollTop = chatWindowRef.scrollHeight;
        return;
    }

    const chatWindowRect = chatWindowRef.getBoundingClientRect();
    const containerRect = messageContainerElement.getBoundingClientRect();
    const desiredOffsetFromTop = 20; 

    let scrollTargetY = containerRect.top; 

    if (imageElement && imageElement.offsetHeight > 0) {
        const imageRect = imageElement.getBoundingClientRect();
        scrollTargetY = imageRect.top;
    }
    
    const scrollBy = scrollTargetY - chatWindowRect.top - desiredOffsetFromTop;
    
    let finalScrollAmount = chatWindowRef.scrollTop + scrollBy;

    if (finalScrollAmount < 0) finalScrollAmount = 0;
    const maxScroll = chatWindowRef.scrollHeight - chatWindowRef.clientHeight;
    if (finalScrollAmount > maxScroll) finalScrollAmount = maxScroll;
    
    chatWindowRef.scrollTo({
        top: finalScrollAmount,
        behavior: 'smooth'
    });
}


export function addMessage(text, sender, isHtml = false, isLargeContentMsg = false, additionalClasses = []) {
    if (!chatWindowRef) {
        console.error("Chat window reference not initialized in ui.js");
        return null;
    }
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', sender, ...additionalClasses);
    
    let contentForHistory = text;
    if (isHtml) {
        messageDiv.innerHTML = text;
    } else {
        // plain text (visitor messages, status notes): never interpret it as HTML
        messageDiv.innerHTML = escapeHtml(text).replace(/\n/g, '<br>');
        contentForHistory = text; 
    }
    
    if (isLargeContentMsg) messageDiv.classList.add('large-content-message');
    
    chatWindowRef.appendChild(messageDiv);
    
    const isSpecialMessage = additionalClasses.includes('image-counter-message') || additionalClasses.includes('warm-up-message') || additionalClasses.includes('message-contains-random-image');

    if (appContextRef && appContextRef.state && !messageDiv.querySelector('.loading-dots') && !isSpecialMessage) {
        const role = sender === 'user' ? 'user' : 'model';
        if (!isHtml || sender === 'user') { 
            // Handled by addMessageToHistory in script.js which now does trimming
            // appContextRef.state.addMessageToHistory(role, contentForHistory);
        }
    } else if (appContextRef && appContextRef.state && additionalClasses.includes('message-contains-random-image')) {
        // Textual representation for image messages added to history by event handler
    }
    
    requestAnimationFrame(() => {
        setTimeout(() => {
            if (sender === 'user') {
                lastUserMessageRef = messageDiv;
                scrollMessageToTop(messageDiv);
            } else if (!additionalClasses.includes('image-counter-message') && !additionalClasses.includes('message-contains-random-image')) {
                // For bot/content responses, scroll so the user's query is at the top
                // Skip random-image messages: they handle their own scroll after img load
                if (lastUserMessageRef) {
                    scrollMessageToTop(lastUserMessageRef);
                } else {
                    scrollMessageToTop(messageDiv);
                }
            }
        }, 0);
    });
    return messageDiv;
}

/** The wiki pages an answer was written from, as links. */
export function addPagesRead(pages) {
    if (!pages.length) return;
    const message = addMessage('', 'bot', false, false, ['chat-read']);
    if (!message) return;
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Read ' + pages.length + (pages.length === 1 ? ' page' : ' pages');
    const list = document.createElement('ul');
    for (const { id, title } of pages) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = '#/wiki/' + encodeURIComponent(id);
        link.textContent = title;
        item.append(link);
        list.append(item);
    }
    details.append(summary, list);
    message.append(details);
}

// The answer while it is being written: shown as it streams in, then replaced in place by the final text.
let draft = null;
let draftText = '';
let draftFrame = 0;

function markdownHtml(markdownText) {
    if (typeof marked !== 'undefined' && typeof marked.parse === 'function') {
        // model output: keep formatting and safe links, drop everything else
        return sanitizeHtml(marked.parse(markdownText));
    }
    return escapeHtml(markdownText).replace(/\n/g, '<br>');
}

/** Add streamed answer text, redrawing at most once per frame. */
export function streamDraft(text) {
    draftText += text;
    if (!draft) draft = addMessage('', 'bot', true, false, ['chat-draft']);
    if (!draft || draftFrame) return;
    draftFrame = requestAnimationFrame(() => {
        draftFrame = 0;
        if (!draft) return;
        draft.innerHTML = markdownHtml(draftText);
        boxSections(draft);
    });
}

/** Stop streaming: a failed answer keeps what it had written so far. */
export function endDraft() {
    if (draftFrame) cancelAnimationFrame(draftFrame);
    if (draft) {
        draft.innerHTML = markdownHtml(draftText);
        boxSections(draft);
        draft.classList.remove('chat-draft');
    }
    draft = null;
    draftText = '';
    draftFrame = 0;
}

/** "Rate this answer 1-5" under an answer. */
export function addRating(url, answerId) {
    if (!chatWindowRef) return;
    chatWindowRef.append(buildRating(url, answerId));
}

/** A button under the answer that asks the next question. Only the latest answer has one. */
export function addNextQuestion(question) {
    if (!chatWindowRef) return;
    chatWindowRef.querySelector('.chat-next')?.remove();
    if (!question) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chat-next';
    button.textContent = question;
    button.addEventListener('click', () => askAssistant(question));
    chatWindowRef.append(button);
}

// Puts each heading and what follows it in a box of its own.
function boxSections(message) {
    for (const heading of message.querySelectorAll(':scope > :is(h1, h2, h3, h4)')) {
        const section = document.createElement('section');
        section.className = 'reply-section';
        heading.before(section);
        section.append(heading);
        while (section.nextSibling && !/^H[1-4]$/.test(section.nextSibling.nodeName)) section.append(section.nextSibling);
    }
}

// Modified setUIDisabledState to accept shouldFocusInput parameter
export function setUIDisabledState(disabled, shouldFocusInput = true) {
    if (userInputRef) {
        userInputRef.disabled = disabled;
        userInputRef.style.opacity = disabled ? "0.7" : "1";
    }
    if (sendBtnRef) {
        sendBtnRef.disabled = disabled;
        sendBtnRef.style.cursor = disabled ? "not-allowed" : "pointer";
        sendBtnRef.style.opacity = disabled ? "0.7" : "1";
    }

    if (suggestionBtnsRef) {
        suggestionBtnsRef.forEach(sBtn => {
            if (sBtn.id === 'viewRandomClassBtn' && sBtn.dataset.allShown === 'true') {
                sBtn.disabled = true;
                sBtn.style.opacity = "0.5";
                sBtn.style.cursor = "not-allowed";
            } else {
                sBtn.disabled = disabled;
                sBtn.style.opacity = disabled ? "0.7" : "1";
                sBtn.style.cursor = disabled ? "not-allowed" : "pointer";
            }
        });
    }

    // Only focus if enabling AND shouldFocusInput is true
    if (!disabled && shouldFocusInput && userInputRef) {
        userInputRef.focus();
    }
}

export function renderMarkdown(markdownText, sender = 'bot', mainContext) {
    const htmlContent = markdownHtml(markdownText);
    // a streamed answer is finished where it was written, so nothing below it moves
    const streamed = sender === 'bot' ? draft : null;
    if (streamed) {
        if (draftFrame) cancelAnimationFrame(draftFrame);
        draft = null;
        draftText = '';
        draftFrame = 0;
        streamed.innerHTML = htmlContent;
        streamed.classList.remove('chat-draft');
    }
    const message = streamed || addMessage(htmlContent, sender, true);
    if (message && sender === 'bot') boxSections(message);

    if (sender === 'bot' && mainContext && mainContext.state) {
        mainContext.state.addMessageToHistory('model', markdownText);
    }
}