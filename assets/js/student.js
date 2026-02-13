/**
 * Student Management Attendance System
 * Student JavaScript File
 * Version: 1.0.0
 */

// ===========================================
// Global Variables
// ===========================================

let studentDataArr = [];
let currentDateFilter = null;
let editingStudentIndex = null;
let deleteStudentIndex = null;


// ===========================================
// DOM Content Loaded Event
// ===========================================

document.addEventListener('DOMContentLoaded', function () {
    // Initialize the application
    initStudentForm();
    initDateSelector();
    initModals();
    loadStudentData();
    checkAuthentication();
});


// ===========================================
// Authentication Check
// ===========================================

function checkAuthentication() {
    const isAuthenticated = sessionStorage.getItem('isAuthenticated');

    // Allow access only if authenticated or on index page
    if (!isAuthenticated && !window.location.href.includes('index.html')) {
        showNotification('Please login to access the student portal.', 'warning');
        setTimeout(function () {
            window.location.href = 'index.html';
        }, 1500);
    }
}


// ===========================================
// Local Storage Functions
// ===========================================

function loadStudentData() {
    const storedData = localStorage.getItem('studentData');

    if (storedData) {
        try {
            studentDataArr = JSON.parse(storedData);
        } catch (e) {
            console.error('Error parsing student data:', e);
            studentDataArr = [];
        }
    }

    // Update UI
    displayFun(studentDataArr);
    updateAttendanceSummary();
    toggleEmptyState();
}

function saveStudentData() {
    localStorage.setItem('studentData', JSON.stringify(studentDataArr));
}

function clearAllData() {
    if (confirm('Are you sure you want to delete all student data? This action cannot be undone.')) {
        studentDataArr = [];
        saveStudentData();
        displayFun(studentDataArr);
        updateAttendanceSummary();
        toggleEmptyState();
        showNotification('All student data has been cleared.', 'success');
    }
}


// ===========================================
// Student Form Functions
// ===========================================

function initStudentForm() {
    const form = document.querySelector('#form1');

    if (form) {
        form.addEventListener('submit', handleFormSubmit);

        // Add real-time validation
        const inputs = form.querySelectorAll('input');
        inputs.forEach(function (input) {
            input.addEventListener('blur', function () {
                validateStudentField(input);
            });

            input.addEventListener('input', function () {
                if (input.classList.contains('is-invalid')) {
                    validateStudentField(input);
                }
            });
        });
    }
}

function validateStudentField(field) {
    const value = field.value.trim();

    if (field.required && value === '') {
        field.classList.add('is-invalid');
        field.classList.remove('is-valid');
        return false;
    }

    // Phone number validation
    if (field.id === 'number' && value !== '') {
        const phoneRegex = /^[0-9]{10,}$/;
        if (!phoneRegex.test(value)) {
            field.classList.add('is-invalid');
            field.classList.remove('is-valid');
            return false;
        }
    }

    field.classList.remove('is-invalid');
    field.classList.add('is-valid');
    return true;
}

function handleFormSubmit(event) {
    event.preventDefault();

    const name = document.querySelector('#name');
    const number = document.querySelector('#number');
    const city = document.querySelector('#city');
    const rollNo = document.querySelector('#rollNo');

    // Validate all fields
    const isNameValid = validateStudentField(name);
    const isNumberValid = validateStudentField(number);
    const isCityValid = validateStudentField(city);
    const isRollNoValid = validateStudentField(rollNo);

    if (!isNameValid || !isNumberValid || !isCityValid || !isRollNoValid) {
        showNotification('Please fill in all required fields correctly.', 'danger');
        return;
    }

    const nameValue = name.value.trim();
    const numberValue = number.value.trim();
    const cityValue = city.value.trim();
    const rollNoValue = rollNo.value.trim();

    // Check for duplicate roll number
    const isDuplicate = studentDataArr.some(function (student, index) {
        if (editingStudentIndex !== null && index === editingStudentIndex) {
            return false;
        }
        return student.rollNo.toLowerCase() === rollNoValue.toLowerCase();
    });

    if (isDuplicate) {
        showNotification('A student with this roll number already exists.', 'danger');
        rollNo.classList.add('is-invalid');
        return;
    }

    if (editingStudentIndex !== null) {
        // Update existing student
        updateStudent(editingStudentIndex, {
            name: nameValue,
            number: numberValue,
            city: cityValue,
            rollNo: rollNoValue
        });
    } else {
        // Add new student
        const studentObj = {
            name: nameValue,
            number: numberValue,
            city: cityValue,
            rollNo: rollNoValue,
            attendance: [],
            createdAt: new Date().toISOString()
        };

        studentDataArr.push(studentObj);
        saveStudentData();
        showNotification('Student added successfully!', 'success');

        displayFun(studentDataArr);
        updateAttendanceSummary();
        toggleEmptyState();
    }

    // Reset form
    resetForm();
}


// ===========================================
// Display Functions
// ===========================================

function displayFun(data) {
    const tbody = document.querySelector('#tbody');
    const loadingState = document.getElementById('loading-state');

    if (!tbody) return;

    // Hide loading state
    if (loadingState) {
        loadingState.style.display = 'none';
    }

    // Clear table body
    tbody.innerHTML = '';

    if (data.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center py-4">
                    <i class="fas fa-info-circle text-muted me-2"></i>
                    No students found. Add a student to get started.
                </td>
            </tr>
        `;
        return;
    }

    data.forEach(function (item, index) {
        const tr = document.createElement('tr');
        tr.className = 'fade-in';
        tr.style.animationDelay = (index * 0.05) + 's';

        // Create cells
        const td1 = document.createElement('td');
        td1.innerHTML = '<strong>' + (index + 1) + '</strong>';
        td1.setAttribute('data-label', '#');

        const td2 = document.createElement('td');
        td2.innerHTML = '<i class="fas fa-user text-muted me-2"></i>' + escapeHtml(item.name);
        td2.setAttribute('data-label', 'Name');

        const td3 = document.createElement('td');
        td3.innerHTML = '<a href="tel:' + item.number + '">' + escapeHtml(item.number) + '</a>';
        td3.setAttribute('data-label', 'Number');

        const td4 = document.createElement('td');
        td4.innerHTML = '<i class="fas fa-city text-muted me-2"></i>' + escapeHtml(item.city);
        td4.setAttribute('data-label', 'City');

        const td5 = document.createElement('td');
        td5.innerHTML = '<span class="badge bg-secondary">' + escapeHtml(item.rollNo) + '</span>';
        td5.setAttribute('data-label', 'Roll No.');

        // Get attendance status for current filter date
        let attendanceStatus = '-';
        let statusClass = '';

        if (item.attendance && item.attendance.length > 0) {
            if (currentDateFilter) {
                const dateAttendance = item.attendance.find(function (record) {
                    return record.date === currentDateFilter;
                });
                if (dateAttendance) {
                    attendanceStatus = dateAttendance.status;
                }
            } else {
                const latestRecord = item.attendance[item.attendance.length - 1];
                if (latestRecord) {
                    attendanceStatus = latestRecord.status;
                }
            }
        }

        statusClass = attendanceStatus === 'Present' ? 'present' : (attendanceStatus === 'Absent' ? 'absent' : '');

        const td6 = document.createElement('td');
        td6.innerHTML = '<span class="attendance-status ' + statusClass + '">' + attendanceStatus + '</span>';
        td6.setAttribute('data-label', 'Attendance');

        // Create action buttons
        const td7 = document.createElement('td');
        td7.className = 'td6';
        td7.setAttribute('data-label', 'Actions');

        // Present button
        const presentBtn = createActionButton('P', 'present-btn', 'check-circle', function () {
            markAttendance(index, 'Present');
        });

        // Absent button
        const absentBtn = createActionButton('A', 'absent-btn', 'times-circle', function () {
            markAttendance(index, 'Absent');
        });

        // History button
        const historyBtn = createActionButton('<i class="fas fa-history"></i>', 'history-btn', null, function () {
            showAttendanceHistory(index);
        }, 'View History');

        // Edit button
        const editBtn = createActionButton('<i class="fas fa-edit"></i>', 'edit-btn', null, function () {
            editStudent(index);
        }, 'Edit');

        // Delete button
        const deleteBtn = createActionButton('<i class="fas fa-trash"></i>', 'delete-btn', null, function () {
            confirmDeleteStudent(index);
        }, 'Delete');

        td7.appendChild(presentBtn);
        td7.appendChild(absentBtn);
        td7.appendChild(historyBtn);
        td7.appendChild(editBtn);
        td7.appendChild(deleteBtn);

        // Append all cells to row
        tr.appendChild(td1);
        tr.appendChild(td2);
        tr.appendChild(td3);
        tr.appendChild(td4);
        tr.appendChild(td5);
        tr.appendChild(td6);
        tr.appendChild(td7);

        tbody.appendChild(tr);
    });
}

function createActionButton(content, className, iconClass, clickHandler, ariaLabel) {
    const btn = document.createElement('button');
    btn.innerHTML = content;
    btn.className = className;
    btn.setAttribute('aria-label', ariaLabel || className);
    btn.setAttribute('type', 'button');
    btn.addEventListener('click', clickHandler);
    return btn;
}


// ===========================================
// Attendance Functions
// ===========================================

function markAttendance(studentIndex, status) {
    if (!studentDataArr[studentIndex]) return;

    const today = getTodayDate();
    const existingRecordIndex = studentDataArr[studentIndex].attendance.findIndex(function (record) {
        return record.date === today;
    });

    const attendanceRecord = {
        status: status,
        date: today,
        time: new Date().toLocaleTimeString(),
        timestamp: new Date().toISOString()
    };

    if (existingRecordIndex !== -1) {
        // Update existing record
        studentDataArr[studentIndex].attendance[existingRecordIndex] = attendanceRecord;
    } else {
        // Add new record
        studentDataArr[studentIndex].attendance.push(attendanceRecord);
    }

    saveStudentData();
    displayFun(studentDataArr);
    updateAttendanceSummary();

    const studentName = studentDataArr[studentIndex].name;
    showNotification(studentName + ' marked as ' + status + '.', 'success');
}

function getTodayDate() {
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const yyyy = today.getFullYear();
    return yyyy + '-' + mm + '-' + dd;
}

function initDateSelector() {
    const dateSelector = document.getElementById('date-selector');

    if (dateSelector) {
        // Set default to today's date
        dateSelector.value = getTodayDate();

        // Handle date change
        dateSelector.addEventListener('change', function () {
            currentDateFilter = this.value || getTodayDate();
            displayFun(studentDataArr);
            updateAttendanceSummary();
        });
    }
}

function filterByDate() {
    const dateSelector = document.getElementById('date-selector');

    if (dateSelector && dateSelector.value) {
        currentDateFilter = dateSelector.value;
        displayFun(studentDataArr);
        updateAttendanceSummary();
        showNotification('Showing records for ' + formatDisplayDate(dateSelector.value), 'info');
    } else {
        showNotification('Please select a date first.', 'warning');
    }
}

function showAllDates() {
    currentDateFilter = null;
    const dateSelector = document.getElementById('date-selector');

    if (dateSelector) {
        dateSelector.value = getTodayDate();
    }

    displayFun(studentDataArr);
    updateAttendanceSummary();
    showNotification('Showing all records.', 'info');
}

function formatDisplayDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function updateAttendanceSummary(dateFilter) {
    const filterDate = dateFilter || currentDateFilter;

    let totalStudents = studentDataArr.length;
    let presentCount = 0;
    let absentCount = 0;
    let notMarkedCount = 0;

    studentDataArr.forEach(function (student) {
        if (student.attendance && student.attendance.length > 0) {
            let record = null;

            if (filterDate) {
                record = student.attendance.find(function (r) {
                    return r.date === filterDate;
                });
            } else {
                record = student.attendance[student.attendance.length - 1];
            }

            if (record) {
                if (record.status === 'Present') {
                    presentCount++;
                } else if (record.status === 'Absent') {
                    absentCount++;
                }
            } else {
                notMarkedCount++;
            }
        } else {
            notMarkedCount++;
        }
    });

    // Update UI
    const totalEl = document.getElementById('total-students');
    const presentEl = document.getElementById('present-count');
    const absentEl = document.getElementById('absent-count');

    if (totalEl) totalEl.textContent = totalStudents;
    if (presentEl) presentEl.textContent = presentCount;
    if (absentEl) absentEl.textContent = absentCount;

    // Calculate attendance percentage
    if (totalStudents > 0) {
        const percentage = Math.round((presentCount / totalStudents) * 100);
        // Could add a percentage display here
    }
}


// ===========================================
// Modal Functions
// ===========================================

function initModals() {
    // Initialize all modals
    const modals = document.querySelectorAll('.modal');
    modals.forEach(function (modal) {
        modal.addEventListener('click', function (event) {
            if (event.target === this) {
                hideModal(this.id);
            }
        });
    });

    // Close modal on escape key
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            const openModals = document.querySelectorAll('.modal.show');
            openModals.forEach(function (modal) {
                hideModal(modal.id);
            });
        }
    });
}

function showModal(modalId) {
    const modal = document.getElementById(modalId);

    if (modal) {
        const bsModal = new bootstrap.Modal(modal);
        bsModal.show();
    }
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);

    if (modal) {
        const bsModal = bootstrap.Modal.getInstance(modal);
        if (bsModal) {
            bsModal.hide();
        }
    }
}


// ===========================================
// Attendance History Modal
// ===========================================

function showAttendanceHistory(studentIndex) {
    const student = studentDataArr[studentIndex];

    if (!student) return;

    const historyDiv = document.getElementById('attendanceHistory');
    const modalTitle = document.querySelector('#attendanceModal .modal-title');

    if (modalTitle) {
        modalTitle.innerHTML = '<i class="fas fa-history me-2"></i>Attendance History - ' + escapeHtml(student.name);
    }

    let historyHTML = '';

    if (student.attendance && student.attendance.length > 0) {
        // Sort by date (newest first)
        const sortedAttendance = student.attendance.slice().sort(function (a, b) {
            return new Date(b.timestamp || b.date) - new Date(a.timestamp || a.date);
        });

        historyHTML = '<div class="attendance-records">';

        sortedAttendance.forEach(function (record) {
            const statusClass = record.status === 'Present' ? 'present' : 'absent';
            const icon = record.status === 'Present' ? 'check-circle' : 'times-circle';

            historyHTML += `
                <div class="attendance-record ${statusClass}">
                    <div class="record-info">
                        <i class="fas fa-${icon} me-2"></i>
                        <strong>${formatDisplayDate(record.date)}</strong>
                    </div>
                    <div class="record-status">
                        <span class="badge ${statusClass === 'present' ? 'bg-success' : 'bg-danger'}">
                            ${record.status}
                        </span>
                        ${record.time ? '<small class="text-muted ms-2">' + record.time + '</small>' : ''}
                    </div>
                </div>
            `;
        });

        historyHTML += '</div>';
    } else {
        historyHTML = `
            <div class="text-center py-4">
                <i class="fas fa-clipboard-list fa-3x text-muted mb-3"></i>
                <p class="text-muted">No attendance records found for this student.</p>
            </div>
        `;
    }

    if (historyDiv) {
        historyDiv.innerHTML = historyHTML;
    }

    showModal('attendanceModal');
}


// ===========================================
// Edit Student Functions
// ===========================================

function editStudent(index) {
    const student = studentDataArr[index];

    if (!student) return;

    editingStudentIndex = index;

    // Populate form
    document.querySelector('#name').value = student.name;
    document.querySelector('#number').value = student.number;
    document.querySelector('#city').value = student.city;
    document.querySelector('#rollNo').value = student.rollNo;

    // Change submit button
    const form = document.querySelector('#form1');
    const submitBtn = form.querySelector('input[type="submit"]');
    submitBtn.value = 'Update Student';
    submitBtn.classList.remove('btn-warning');
    submitBtn.classList.add('btn-success');

    // Update form heading
    const formHeading = document.querySelector('#form-heading');
    if (formHeading) {
        formHeading.innerHTML = '<i class="fas fa-edit me-2"></i>Edit Student';
    }

    // Scroll to form
    document.querySelector('.studentData').scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });

    showNotification('Edit mode activated. Update the student details below.', 'info');
}

function updateStudent(index, data) {
    if (!studentDataArr[index]) return;

    studentDataArr[index].name = data.name;
    studentDataArr[index].number = data.number;
    studentDataArr[index].city = data.city;
    studentDataArr[index].rollNo = data.rollNo;
    studentDataArr[index].updatedAt = new Date().toISOString();

    saveStudentData();
    displayFun(studentDataArr);

    showNotification('Student updated successfully!', 'success');
}

function resetForm() {
    const form = document.querySelector('#form1');

    if (form) {
        form.reset();

        // Reset submit button
        const submitBtn = form.querySelector('input[type="submit"]');
        submitBtn.value = 'Add';
        submitBtn.classList.remove('btn-success');
        submitBtn.classList.add('btn-warning');

        // Remove validation classes
        form.querySelectorAll('.form-control').forEach(function (el) {
            el.classList.remove('is-valid', 'is-invalid');
        });

        // Reset edit mode
        editingStudentIndex = null;

        // Reset form heading
        const formHeading = document.querySelector('#form-heading');
        if (formHeading) {
            formHeading.innerHTML = '<i class="fas fa-user-plus me-2"></i>Add New Student';
        }
    }
}


// ===========================================
// Delete Student Functions
// ===========================================

function confirmDeleteStudent(index) {
    deleteStudentIndex = index;
    const student = studentDataArr[index];

    if (!student) return;

    // Show confirmation modal
    showModal('deleteConfirmModal');

    // Update modal content
    const modalBody = document.querySelector('#deleteConfirmModal .modal-body');
    if (modalBody) {
        modalBody.innerHTML = `
            <p class="mb-3">Are you sure you want to delete <strong>${escapeHtml(student.name)}</strong>?</p>
            <p class="text-muted mb-0">This action cannot be undone. All attendance records for this student will also be deleted.</p>
        `;
    }

    // Set up confirm button
    const confirmBtn = document.getElementById('confirm-delete-btn');
    if (confirmBtn) {
        confirmBtn.onclick = function () {
            deleteStudent(deleteStudentIndex);
            hideModal('deleteConfirmModal');
        };
    }
}

function deleteStudent(index) {
    if (index < 0 || index >= studentDataArr.length) return;

    const studentName = studentDataArr[index].name;
    studentDataArr.splice(index, 1);
    saveStudentData();
    displayFun(studentDataArr);
    updateAttendanceSummary();
    toggleEmptyState();

    showNotification('Student "' + studentName + '" has been deleted.', 'success');
}


// ===========================================
// Export Functions
// ===========================================

function exportData() {
    if (studentDataArr.length === 0) {
        showNotification('No data to export.', 'warning');
        return;
    }

    // Create CSV data
    let csvContent = 'Name,Phone Number,City,Roll No,Total Attendance,Present,Absent\n';

    studentDataArr.forEach(function (student) {
        const totalAttendance = student.attendance ? student.attendance.length : 0;
        const present = student.attendance ? student.attendance.filter(function (r) {
            return r.status === 'Present';
        }).length : 0;
        const absent = student.attendance ? student.attendance.filter(function (r) {
            return r.status === 'Absent';
        }).length : 0;

        csvContent += '"' + student.name + '",';
        csvContent += '"' + student.number + '",';
        csvContent += '"' + student.city + '",';
        csvContent += '"' + student.rollNo + '",';
        csvContent += totalAttendance + ',';
        csvContent += present + ',';
        csvContent += absent + '\n';
    });

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    // Set file name with date
    const date = new Date().toISOString().split('T')[0];
    link.setAttribute('href', url);
    link.setAttribute('download', 'attendance_data_' + date + '.csv');
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showNotification('Data exported successfully!', 'success');
}


// ===========================================
// UI Utility Functions
// ===========================================

function toggleEmptyState() {
    const emptyState = document.getElementById('empty-state');
    const tableSection = document.querySelector('.table-responsive');

    if (emptyState && tableSection) {
        if (studentDataArr.length === 0) {
            emptyState.style.display = 'block';
            tableSection.style.display = 'none';
        } else {
            emptyState.style.display = 'none';
            tableSection.style.display = 'block';
        }
    }
}

function escapeHtml(text) {
    if (!text) return '';

    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}


// ===========================================
// Search Functionality
// ===========================================

function searchStudents(query) {
    query = query.toLowerCase().trim();

    if (!query) {
        return studentDataArr;
    }

    return studentDataArr.filter(function (student) {
        return student.name.toLowerCase().includes(query) ||
            student.city.toLowerCase().includes(query) ||
            student.rollNo.toLowerCase().includes(query) ||
            student.number.includes(query);
    });
}


// ===========================================
// Initialize Search (if added to HTML)
// ===========================================

function initSearch() {
    const searchInput = document.getElementById('search-input');

    if (searchInput) {
        searchInput.addEventListener('input', debounce(function () {
            const query = this.value;
            const filteredData = searchStudents(query);
            displayFun(filteredData);
        }, 300));
    }
}


// ===========================================
// Expose Functions Globally
// ===========================================

window.submitFun1 = handleFormSubmit;
window.markAttendance = markAttendance;
window.filterByDate = filterByDate;
window.showAllDates = showAllDates;
window.showAttendanceHistory = showAttendanceHistory;
window.editStudent = editStudent;
window.deleteStudent = deleteStudent;
window.confirmDeleteStudent = confirmDeleteStudent;
window.saveStudentEdit = function () {
    if (editingStudentIndex !== null) {
        const name = document.querySelector('#edit-name').value.trim();
        const number = document.querySelector('#edit-number').value.trim();
        const city = document.querySelector('#edit-city').value.trim();
        const rollNo = document.querySelector('#edit-rollNo').value.trim();

        if (!name || !number || !city || !rollNo) {
            showNotification('Please fill in all fields.', 'danger');
            return;
        }

        updateStudent(editingStudentIndex, { name, number, city, rollNo });
        hideModal('editStudentModal');
    }
};

window.clearAllData = clearAllData;
window.exportData = exportData;
window.resetForm = resetForm;
window.logout = function () {
    sessionStorage.removeItem('isAuthenticated');
    sessionStorage.removeItem('username');
    window.location.href = 'index.html';
};

window.showNotification = function (message, type) {
    type = type || 'info';

    let toastContainer = document.querySelector('.toast-container');

    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container position-fixed top-0 end-0 p-3';
        toastContainer.style.zIndex = '9999';
        document.body.appendChild(toastContainer);
    }

    const toast = document.createElement('div');
    toast.className = 'toast align-items-center border-0';
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'assertive');
    toast.setAttribute('aria-atomic', 'true');

    const bgClass = {
        'success': 'bg-success',
        'danger': 'bg-danger',
        'warning': 'bg-warning',
        'info': 'bg-info'
    }[type] || 'bg-primary';

    const icon = {
        'success': 'check-circle',
        'danger': 'exclamation-circle',
        'warning': 'exclamation-triangle',
        'info': 'info-circle'
    }[type] || 'info-circle';

    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body text-white ${bgClass}">
                <i class="fas fa-${icon} me-2"></i>
                ${escapeHtml(message)}
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
    `;

    toastContainer.appendChild(toast);

    const bsToast = new bootstrap.Toast(toast, {
        autohide: true,
        delay: 5000
    });

    bsToast.show();

    toast.addEventListener('hidden.bs.toast', function () {
        toast.remove();
    });
};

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
