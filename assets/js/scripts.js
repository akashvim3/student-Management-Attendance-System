/**
 * Student Management Attendance System
 * Main JavaScript File
 * Version: 1.0.0
 */

// ===========================================
// DOM Content Loaded Event
// ===========================================

document.addEventListener('DOMContentLoaded', function () {
    // Initialize the application
    initMobileMenu();
    initLoginForm();
    initPasswordToggle();
    initSmoothScroll();
});


// ===========================================
// Mobile Menu Functionality
// ===========================================

function initMobileMenu() {
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');

    if (!hamburger || !navMenu) return;

    // Toggle mobile menu
    hamburger.addEventListener('click', function () {
        const isExpanded = hamburger.getAttribute('aria-expanded') === 'true';
        hamburger.setAttribute('aria-expanded', !isExpanded);
        hamburger.setAttribute('aria-label', isExpanded ? 'Open navigation menu' : 'Close navigation menu');
        navMenu.classList.toggle('active');
    });

    // Close menu when clicking on a nav link
    navLinks.forEach(function (link) {
        link.addEventListener('click', function () {
            hamburger.classList.remove('active');
            hamburger.setAttribute('aria-expanded', 'false');
            navMenu.classList.remove('active');
        });
    });

    // Close menu when clicking outside
    document.addEventListener('click', function (event) {
        if (!hamburger.contains(event.target) && !navMenu.contains(event.target)) {
            hamburger.classList.remove('active');
            hamburger.setAttribute('aria-expanded', 'false');
            navMenu.classList.remove('active');
        }
    });

    // Close menu on escape key
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && navMenu.classList.contains('active')) {
            hamburger.classList.remove('active');
            hamburger.setAttribute('aria-expanded', 'false');
            navMenu.classList.remove('active');
            hamburger.focus();
        }
    });
}


// ===========================================
// Login Form Functionality
// ===========================================

function initLoginForm() {
    const form = document.querySelector('#form');
    if (!form) return;

    form.addEventListener('submit', submitFun);

    // Add real-time validation
    const inputs = form.querySelectorAll('input');
    inputs.forEach(function (input) {
        input.addEventListener('blur', function () {
            validateField(input);
        });

        input.addEventListener('input', function () {
            if (input.classList.contains('is-invalid')) {
                validateField(input);
            }
        });
    });
}

function validateField(field) {
    const value = field.value.trim();

    if (field.required && value === '') {
        field.classList.add('is-invalid');
        field.classList.remove('is-valid');
        return false;
    }

    // Email validation
    if (field.type === 'email' && value !== '') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
            field.classList.add('is-invalid');
            field.classList.remove('is-valid');
            return false;
        }
    }

    field.classList.remove('is-invalid');
    field.classList.add('is-valid');
    return true;
}

function submitFun(event) {
    event.preventDefault();

    const username = document.querySelector('#name');
    const password = document.querySelector('#password');
    const submitBtn = document.querySelector('#submit');

    // Validate all fields
    const isUsernameValid = validateField(username);
    const isPasswordValid = validateField(password);

    if (!isUsernameValid || !isPasswordValid) {
        showNotification('Please fill in all required fields correctly.', 'danger');
        return;
    }

    // Get values
    const usernameValue = username.value.trim();
    const passwordValue = password.value;

    // Disable submit button during processing
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Signing in...';

    // Simulate authentication delay
    setTimeout(function () {
        // Demo credentials
        const validCredentials = {
            username: 'Akash',
            password: 'vimal'
        };

        if (usernameValue === validCredentials.username && passwordValue === validCredentials.password) {
            // Store authentication status
            sessionStorage.setItem('isAuthenticated', 'true');
            sessionStorage.setItem('username', usernameValue);

            // Show success message
            showNotification('Login successful! Redirecting to student portal...', 'success');

            // Redirect after short delay
            setTimeout(function () {
                window.location.href = 'student.html';
            }, 1000);
        } else {
            // Show error message
            showNotification('Invalid username or password. Please try again.', 'danger');

            // Reset form
            form.reset();
            form.querySelectorAll('.form-control').forEach(function (el) {
                el.classList.remove('is-valid');
            });

            // Re-enable submit button
            submitBtn.disabled = false;
            submitBtn.value = 'Sign In';
        }
    }, 800);
}


// ===========================================
// Password Toggle Functionality
// ===========================================

function initPasswordToggle() {
    const passwordInput = document.querySelector('#password');
    const toggleBtn = document.querySelector('.password-toggle');

    if (!passwordInput || !toggleBtn) return;

    toggleBtn.addEventListener('click', function () {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);

        // Update icon
        const icon = toggleBtn.querySelector('i');
        if (type === 'text') {
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
            toggleBtn.setAttribute('aria-label', 'Hide password');
        } else {
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
            toggleBtn.setAttribute('aria-label', 'Show password');
        }
    });
}


// ===========================================
// Smooth Scroll Functionality
// ===========================================

function initSmoothScroll() {
    const links = document.querySelectorAll('a[href^="#"]');

    links.forEach(function (link) {
        link.addEventListener('click', function (e) {
            const href = this.getAttribute('href');

            if (href === '#') return;

            const target = document.querySelector(href);

            if (target) {
                e.preventDefault();
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });

                // Update URL without jumping
                history.pushState(null, null, href);
            }
        });
    });
}


// ===========================================
// Notification System
// ===========================================

function showNotification(message, type) {
    type = type || 'info';

    // Check if toast container exists
    let toastContainer = document.querySelector('.toast-container');

    if (!toastContainer) {
        // Create toast container
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container position-fixed top-0 end-0 p-3';
        toastContainer.style.zIndex = '9999';
        document.body.appendChild(toastContainer);
    }

    // Create toast element
    const toastId = 'toast-' + Date.now();
    const toast = document.createElement('div');
    toast.id = toastId;
    toast.className = 'toast align-items-center border-0';
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'assertive');
    toast.setAttribute('aria-atomic', 'true');

    // Set color based on type
    const bgClass = {
        'success': 'bg-success',
        'danger': 'bg-danger',
        'warning': 'bg-warning',
        'info': 'bg-info'
    }[type] || 'bg-primary';

    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body text-white ${bgClass}">
                <i class="fas fa-${getIconForType(type)} me-2"></i>
                ${message}
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
    `;

    toastContainer.appendChild(toast);

    // Initialize and show toast
    const bsToast = new bootstrap.Toast(toast, {
        autohide: true,
        delay: 5000
    });

    bsToast.show();

    // Remove toast from DOM after hiding
    toast.addEventListener('hidden.bs.toast', function () {
        toast.remove();
    });
}

function getIconForType(type) {
    const icons = {
        'success': 'check-circle',
        'danger': 'exclamation-circle',
        'warning': 'exclamation-triangle',
        'info': 'info-circle'
    };
    return icons[type] || 'info-circle';
}


// ===========================================
// Utility Functions
// ===========================================

/**
 * Debounce function for performance optimization
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction() {
        const context = this;
        const args = arguments;
        const later = function () {
            timeout = null;
            func.apply(context, args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Format date to locale string
 */
function formatDate(date) {
    const options = {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    };
    return new Date(date).toLocaleDateString(undefined, options);
}

/**
 * Format time to locale string
 */
function formatTime(date) {
    const options = {
        hour: '2-digit',
        minute: '2-digit'
    };
    return new Date(date).toLocaleTimeString(undefined, options);
}

/**
 * Check if element is in viewport
 */
function isInViewport(element) {
    const rect = element.getBoundingClientRect();
    return (
        rect.top >= 0 &&
        rect.left >= 0 &&
        rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
        rect.right <= (window.innerWidth || document.documentElement.clientWidth)
    );
}

/**
 * Copy text to clipboard
 */
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        showNotification('Copied to clipboard!', 'success');
        return true;
    } catch (err) {
        showNotification('Failed to copy to clipboard.', 'danger');
        return false;
    }
}


// ===========================================
// Export Functions (for use in other files)
// ===========================================

window.logout = function () {
    sessionStorage.removeItem('isAuthenticated');
    sessionStorage.removeItem('username');
    showNotification('You have been logged out.', 'info');
};

window.showNotification = showNotification;
window.formatDate = formatDate;
window.formatTime = formatTime;
window.copyToClipboard = copyToClipboard;
window.debounce = debounce;
