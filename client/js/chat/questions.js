// Example questions for the chat. Home, the chat's welcome and anything else that wants to
// start a conversation send the same event, and the dock opens and asks it.
export const exampleQuestions = [
    'What has Justin built with LLMs?',
    'Tell me about his Connect 4 project',
    'Is he a good fit for an AI Engineer role?',
    'What is his work experience?'
];

const ASK_EVENT = 'ask-assistant';
const OPEN_EVENT = 'open-assistant';

export const askAssistant = question => document.dispatchEvent(new CustomEvent(ASK_EVENT, { detail: question }));
export const onAsk = handler => document.addEventListener(ASK_EVENT, event => handler(event.detail));

// Opens the chat without asking anything, ready for the visitor to type.
export const openAssistant = () => document.dispatchEvent(new CustomEvent(OPEN_EVENT));
export const onOpen = handler => document.addEventListener(OPEN_EVENT, () => handler());

/** @returns {HTMLElement} a list of buttons that each ask their question */
export function buildQuestions(questions = exampleQuestions) {
    const list = document.createElement('ul');
    list.className = 'ask-list';
    for (const question of questions) {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'ask-question';
        button.textContent = question;
        button.addEventListener('click', () => askAssistant(question));
        item.append(button);
        list.append(item);
    }
    return list;
}
