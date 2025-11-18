// ChatWindow.js - OOP, DRY chat window for both private and group chat
// Usage: new ChatWindow({ type: 'private' | 'group', ...options })

class ChatWindow {
    constructor({
        containerId,
        messages,
        currentUser,
        onReply,
        onForward,
        onReact,
        onProfile,
        onMenu,
        isGroup = false,
        groupMembers = [],
        groupName = '',
        groupAvatar = '',
        groupDescription = '',
        showMembersDropdown = false
    }) {
        this.container = document.getElementById(containerId);
        this.messages = messages || [];
        this.currentUser = currentUser;
        this.onReply = onReply;
        this.onForward = onForward;
        this.onReact = onReact;
        this.onProfile = onProfile;
        this.onMenu = onMenu;
        this.isGroup = isGroup;
        this.groupMembers = groupMembers;
        this.groupName = groupName;
        this.groupAvatar = groupAvatar;
        this.groupDescription = groupDescription;
        this.showMembersDropdown = showMembersDropdown;
    }

    renderHeader() {
        let html = `<div class='chat-header-bar'>`;
        html += `<button class='chat-back-btn' onclick='window.history.back()' title='Back'>&#8592;</button>`;
        if (this.isGroup) {
            html += `<img src='${this.groupAvatar || 'avatars/group.png'}' alt='group' class='chat-avatar' style='width:40px;height:40px;'>`;
            html += `<a href='chat-details.html?groupId=${encodeURIComponent(window.location.search.split('groupId=')[1] || '')}' class='chat-header-title' style='color:#fff;text-decoration:none;cursor:pointer;'>${this.groupName}</a>`;
            html += `<div class='chat-header-name'>@${this.currentUser}</div>`;
        } else {
            html += `<div class='chat-header-title'>Chat</div>`;
            html += `<div class='chat-header-name'>@${this.currentUser}</div>`;
        }
        html += `</div>`;
        if (this.isGroup && this.groupDescription) {
            html += `<div class='chat-group-desc' style='margin-bottom:8px;padding:8px 16px 0 16px;'><b>Description:</b> ${this.groupDescription}</div>`;
        }
        // WhatsApp-style modal for group info/options
        html += `
        <div id='groupStatusModal' style='display:none;position:fixed;top:0;left:0;width:100vw;height:100vh;background:#0007;z-index:3000;align-items:center;justify-content:center;'>
            <div style='background:#fff;padding:32px 24px 18px 24px;border-radius:18px;max-width:340px;width:90vw;box-shadow:0 8px 32px #2193b044;position:relative;text-align:left;'>
                <span id='closeGroupStatusModal' style='position:absolute;top:8px;right:16px;font-size:1.5rem;cursor:pointer;color:#2193b0;'>&times;</span>
                <h3 style='margin-bottom:10px;color:#2193b0;'>Group Info</h3>
                <div style='margin-bottom:10px;'><b>Name:</b> ${this.groupName}</div>
                <div style='margin-bottom:10px;'><b>Description:</b> ${this.groupDescription}</div>
                <div style='margin-bottom:10px;'><b>Members:</b></div>
                <ul style='padding-left:18px;margin-bottom:18px;'>${this.groupMembers.map(m => `<li style='margin-bottom:4px;'><span style='color:#2193b0;font-weight:600;'>${m.handle}</span>${m.role==='admin'?' <span style=\'color:#e53935;font-size:0.95em;\'>(admin)</span>':''}</li>`).join('')}</ul>
                <div style='margin-top:18px;'>
                    <button style='width:100%;margin-bottom:8px;background:#2193b0;color:#fff;border:none;border-radius:8px;font-weight:700;padding:10px 0;'>Group Settings</button>
                    <button style='width:100%;background:#e53935;color:#fff;border:none;border-radius:8px;font-weight:700;padding:10px 0;'>Exit Group</button>
                </div>
            </div>
        </div>`;
        return html;
    }
    // Attach WhatsApp-style modal logic after rendering
    static attachGroupStatusModalEvents() {
        setTimeout(() => {
            const btn = document.getElementById('groupStatusMenuBtn');
            const modal = document.getElementById('groupStatusModal');
            const closeBtn = document.getElementById('closeGroupStatusModal');
            if (btn && modal) {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    modal.style.display = 'flex';
                };
            }
            if (closeBtn && modal) {
                closeBtn.onclick = () => { modal.style.display = 'none'; };
            }
            window.addEventListener('click', (e) => {
                if (modal && modal.style.display === 'flex' && !modal.contains(e.target) && e.target !== btn) {
                    modal.style.display = 'none';
                }
            });
        }, 100);
    }

    renderMessages() {
        return `<div id='chatOutput' class='custom-chat-messages'>${!this.messages.length ? `<p style='text-align:center;color:#999;padding:20px;'>No messages yet.</p>` : ''}` +
            this.messages.map(m => this.renderMessageBubble(m)).join('') +
            `</div>`;
    }

    renderMessageBubble(m) {
        const isSender = m.sender === this.currentUser;
        let replyHtml = '';
        if (m.replyTo && m.replyTo.sender && m.replyTo.text) {
            replyHtml = `<div class='custom-reply-preview'>` +
                `<strong>Reply to ${m.replyTo.sender}:</strong> <span>${m.replyTo.text}</span></div>`;
        }
        const menuId = `menu-${m._id}`;
        return `<div class='custom-message ${isSender ? 'custom-message-sent' : 'custom-message-received'}'>` +
            `<div class='custom-message-bubble'>` +
            `<span class='custom-message-sender' onclick='${this.onProfile ? `${this.onProfile}(` + JSON.stringify(m.sender) + `)` : ''}'>${m.sender}</span>` +
            replyHtml +
            `<div class='custom-message-text'>${m.text}</div>` +
            `<span class='custom-message-menu' onclick="${this.onMenu ? `${this.onMenu}('${m._id}')` : `window.toggleMenu('${m._id}')`}">&#8230;</span>` +
            `<div id="${menuId}" class="dropdown-menu-modern" style="display:none;position:absolute;right:-2px;top:32px;z-index:10;min-width:180px;max-width:260px;max-height:220px;overflow-y:auto;padding:8px 0;">` +
                `<ul style="list-style:none;margin:0;padding:0;">` +
                    `<li onclick="${this.onReply ? `${this.onReply}('${m._id}','${m.sender}','${m.text.replace(/"/g, '&quot;')}')` : ''}" class="dropdown-item">Reply to message</li>` +
                    `<li onclick="${this.onForward ? `${this.onForward}('${m._id}')` : ''}" class="dropdown-item">Forward message</li>` +
                    `<li onclick="${this.onReact ? `${this.onReact}('${m._id}')` : ''}" class="dropdown-item">React to message</li>` +
                `</ul>` +
            `</div>` +
            `</div>` +
        `</div>`;
    }

    renderInputBar() {
        return `<form id='sendMsgForm' class='chat-input-bar' autocomplete='off'>` +
            `<input type='text' id='msgInput' class='chat-message-input' placeholder='Type a message...' autocomplete='off'>` +
            `<button type='submit' class='chat-send-btn' id='sendGroupMsgBtn' title='Send'>` +
                `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='#fff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'><line x1='22' y1='2' x2='11' y2='13'></line><polygon points='22 2 15 22 11 13 2 9 22 2'></polygon></svg>` +
            `</button>` +
        `</form>`;
    }

    render() {
        let html = this.renderHeader();
        html += this.renderMessages();
        html += `<div id='replyPreview' class='custom-reply-preview' style='display:none;margin:0 8px 6px 8px;'></div>`;
        html += this.renderInputBar();
        setTimeout(() => {
            if (this.isGroup) window.ChatWindow.attachGroupStatusModalEvents();
        }, 0);
        return html;
    }
}

window.ChatWindow = ChatWindow;
