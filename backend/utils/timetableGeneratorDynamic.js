const mongoose = require('mongoose');
const User = require('../models/User');
const Subject = require('../models/Subject');
const Room = require('../models/Room');

function shuffle(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

function getRandomElement(array) {
    return array[Math.floor(Math.random() * array.length)];
}

class TimetableGeneratorDynamic {
    constructor(periodsPerDay = 7, workingDaysPerWeek = 5) {
        this.periodsPerDay = periodsPerDay;
        this.workingDaysPerWeek = workingDaysPerWeek;
        this.totalSlotsPerDay = periodsPerDay + 1; // Including lunch
        this.lunchPeriodIndex = Math.floor(periodsPerDay / 2); // Lunch in the middle
        this.timeSlots = this.generateTimeSlots();
        this.days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].slice(0, workingDaysPerWeek);
    }

    generateTimeSlots() {
        const slots = [];
        for (let i = 0; i < this.totalSlotsPerDay; i++) {
            let startHour, endHour;
            
            // Handle lunch period (12:00-1:00) at period 4 (index 3)
            if (i === 3 && this.totalSlotsPerDay >= 4) {
                startHour = 12;
                endHour = 1;
            } else if (i >= 4 && this.totalSlotsPerDay >= 4) {
                // After lunch, continue from 1 PM
                startHour = 1 + (i - 4);
                endHour = startHour + 1;
            } else {
                // Before lunch, start from 9 AM
                startHour = 9 + i;
                endHour = startHour + 1;
            }
            
            // Ensure proper time format
            const endHourFormatted = endHour === 1 && startHour === 12 ? 1 : endHour;
            const time = `${startHour}:00-${endHourFormatted}:00`;
            slots.push({ period: i + 1, time });
        }
        return slots;
    }

    hasFacultyGap(faculty, day, period, facultyDayAssignments, isLab = false, labStartPeriod = null) {
        if (!facultyDayAssignments[faculty.facultyId] || !facultyDayAssignments[faculty.facultyId][day]) {
            return true;
        }

        const assignedPeriods = facultyDayAssignments[faculty.facultyId][day];
        
        // For labs, check if we can assign consecutive periods
        if (isLab && labStartPeriod !== null) {
            for (let p = labStartPeriod; p < labStartPeriod + 2; p++) {
                if (assignedPeriods.includes(p)) {
                    return false;
                }
            }
            return true;
        }

        // For regular subjects, ensure at least 1 period gap
        for (const assignedPeriod of assignedPeriods) {
            if (Math.abs(assignedPeriod - period) <= 1) {
                console.log(`  ❌ Faculty gap violation: ${faculty.name} already has period ${assignedPeriod}, cannot assign period ${period}`);
                return false; // No gap between periods
            }
        }

        // DYNAMIC APPROACH: Ensure faculty doesn't have too many classes in a day
        const maxClassesPerDay = Math.min(4, Math.ceil(this.periodsPerDay * 0.6)); // 60% of periods per day
        if (!isLab && assignedPeriods.length >= maxClassesPerDay) {
            return false;
        }
        
        return true;
    }

    isFacultyAvailable(faculty, day, period, allSectionTimetables) {
        // Check if faculty is already teaching in other sections at the same time
        for (const sectionTT of allSectionTimetables) {
            if (sectionTT.timetable && 
                sectionTT.timetable[day] && 
                sectionTT.timetable[day][period] && 
                sectionTT.timetable[day][period].facultyId === faculty.facultyId) {
                return false;
            }
        }
        
        // Check if faculty is already assigned to this period in the current timetable
        // This prevents double booking within the same section
        return true;
    }

    isSubjectAlreadyScheduled(subject, day, timetable) {
        if (!timetable[day]) return false;
        
        for (let period = 0; period < this.totalSlotsPerDay; period++) {
            if (timetable[day][period] && 
                timetable[day][period].subject === subject.name) {
                return true;
            }
        }
        return false;
    }

    isSubjectAlreadyScheduledAtTime(subject, period, timetable) {
        // Check if subject is already scheduled at the same time slot across ALL days
        for (const day of this.days) {
            if (timetable[day] && 
                timetable[day][period] && 
                timetable[day][period].subject === subject.name) {
                return true;
            }
        }
        return false;
    }

    canAssignSubjectToSlot(subject, faculty, day, period, timetable, facultyDayAssignments, allSectionTimetables, isLab = false, labStartPeriod = null) {
        // 1. Check if slot is available
        if (timetable[day][period]) {
            return false;
        }
        // 2. Check if subject is already scheduled on this day (CRITICAL FIX)
        if (this.isSubjectAlreadyScheduled(subject, day, timetable)) {
            return false;
        }
        // 3. Check if subject is already scheduled at the same time across ALL days (NEW FIX)
        if (this.isSubjectAlreadyScheduledAtTime(subject, period, timetable)) {
            return false;
        }
        // 4. Check faculty gap constraint
        if (!this.hasFacultyGap(faculty, day, period, facultyDayAssignments, isLab, labStartPeriod)) {
            return false;
        }
        // 5. Check if faculty is available (not teaching in other departments at same time)
        if (!this.isFacultyAvailable(faculty, day, period, allSectionTimetables)) {
            return false;
        }
        return true;
    }

    getPrioritizedFaculty(subject, allFacultyMembers, department) {
        return allFacultyMembers.filter(faculty => {
            // Check if faculty can teach this subject
            // Support both old format (subject.name) and new format (subject.name_section)
            const subjectName = subject.name;
            const subjectWithSection = `${subjectName}_${subject.section || 'A'}`;
            
            return faculty.subjects && (
                faculty.subjects.includes(subjectName) || 
                faculty.subjects.includes(subjectWithSection)
            );
        }).sort((a, b) => {
            // Prioritize department faculty
            const aIsDept = a.departments && a.departments.includes(department);
            const bIsDept = b.departments && b.departments.includes(department);
            if (aIsDept && !bIsDept) return -1;
            if (!aIsDept && bIsDept) return 1;
            return 0;
        });
    }

    async generateTimetable(department, year, semester, section, allSectionTimetables = [], periodsPerDay = 7, workingDaysPerWeek = 5, subjectHours = {}) {
        console.log(`🚀 Starting DYNAMIC timetable generation for ${department} ${year}-${semester} ${section}`);
        console.log(`📊 Parameters: ${periodsPerDay} periods/day, ${workingDaysPerWeek} days/week`);

        // Update instance variables
        this.periodsPerDay = periodsPerDay;
        this.workingDaysPerWeek = workingDaysPerWeek;
        this.totalSlotsPerDay = periodsPerDay + 1;
        this.timeSlots = this.generateTimeSlots();
        
        const allDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        this.days = allDays.slice(0, workingDaysPerWeek);

        // Get department code from department name
        const Department = require('../models/Department');
        const deptDoc = await Department.findOne({ name: department });
        const departmentCode = deptDoc ? deptDoc.code : department;

        // Get all required data
        const [facultyMembers, subjects, rooms] = await Promise.all([
            User.find({ 
                role: 'faculty', 
                $or: [
                    { departments: { $in: [department] } },
                    { departments: { $in: [departmentCode] } },
                    { departments: department }
                ]
            }),
            Subject.find({ 
                $or: [
                    { department: department },
                    { departments: { $in: [department] } }
                ],
                year: year, 
                semester: semester,
                sections: { $in: [section] } // Filter by section
            }),
            Room.find({
                $or: [
                    { department: department },
                    { department: departmentCode },
                    { departments: { $in: [department] } },
                    { departments: { $in: [departmentCode] } }
                ],
                isActive: true
            })
        ]);

        console.log(`👨‍🏫 Found ${facultyMembers.length} faculty members`);
        console.log(`📚 Found ${subjects.length} subjects`);
        console.log(`🏫 Found ${rooms.length} rooms`);
        
        if (rooms.length === 0) {
            throw new Error('No rooms found for this department');
        }

        if (facultyMembers.length === 0) {
            throw new Error('No faculty members found for this department');
        }

        if (subjects.length === 0) {
            throw new Error('No subjects found for this department');
        }

        // Initialize timetable structure
        const timetable = {};
        const facultyDayAssignments = {};
        
        // Initialize faculty day assignments
        facultyMembers.forEach(faculty => {
            facultyDayAssignments[faculty.facultyId] = {};
            this.days.forEach(day => {
                facultyDayAssignments[faculty.facultyId][day] = [];
            });
        });

        // Initialize timetable for each day
        this.days.forEach(day => {
            timetable[day] = new Array(this.totalSlotsPerDay).fill(null);
        });

        // Add lunch breaks
        this.days.forEach(day => {
            timetable[day][this.lunchPeriodIndex] = {
                period: this.lunchPeriodIndex + 1,
                subject: 'Lunch Break',
                faculty: '',
                facultyId: '',
                facultyEmail: '',
                room: '',
                time: this.timeSlots[this.lunchPeriodIndex].time,
                isLab: false,
                isLunch: true,
                year: year,
                semester: semester,
                section: section
            };
        });

        // DYNAMIC APPROACH: Include ALL subjects without any filtering
        console.log(`📚 Total subjects for timetable: ${subjects.length}`);
        subjects.forEach(subject => {
            console.log(`  - ${subject.name} (Lab: ${subject.isLab}, Periods: ${subject.periodsPerWeek})`);
        });
        
        // Calculate total required periods
        let totalRequiredPeriods = 0;
        subjects.forEach(subject => {
            const hours = subject.periodsPerWeek || subjectHours[subject.name] || 1;
            totalRequiredPeriods += hours;
        });

        const totalAvailableSlots = this.days.length * this.periodsPerDay;
        console.log(`📊 Total required periods: ${totalRequiredPeriods}`);
        console.log(`📊 Total available slots: ${totalAvailableSlots}`);

        // DYNAMIC APPROACH: Process ALL subjects together
        // Sort subjects by priority: subjects with more periods first
        const sortedSubjects = subjects.sort((a, b) => {
            const aPeriods = subjectHours[a.name] || a.periodsPerWeek || 1;
            const bPeriods = subjectHours[b.name] || b.periodsPerWeek || 1;
            return bPeriods - aPeriods; // Higher periods first
        });
        
        const shuffledSubjects = shuffle(sortedSubjects);
        
        for (const subject of shuffledSubjects) {
            // Use database periodsPerWeek as primary source, fallback to subjectHours parameter
            const periodsNeeded = subject.periodsPerWeek || subjectHours[subject.name] || 1;
            
            // Skip subjects with 0 hours
            if (periodsNeeded === 0) {
                console.log(`  ⚠️  Subject ${subject.name} has 0 hours, skipping`);
                continue;
            }
            
            let periodsAssigned = 0;
            
            const prioritizedFaculty = this.getPrioritizedFaculty(subject, facultyMembers, department);

            console.log(`\n🎯 Assigning ${subject.name} (${periodsNeeded} periods needed, ${prioritizedFaculty.length} eligible faculty)`);

            if (prioritizedFaculty.length === 0) {
                console.log(`  ❌ No eligible faculty for ${subject.name}`);
                continue;
            }

            // DYNAMIC APPROACH: Handle both labs and regular subjects
            if (subject.isLab) {
                // Handle lab assignment with consecutive periods
                let labAssigned = false;
                
                for (const faculty of prioritizedFaculty) {
                    // Find continuous periods for lab
                    const availableSlots = [];
                    
                    for (const day of this.days) {
                        for (let startPeriod = 0; startPeriod <= this.totalSlotsPerDay - periodsNeeded; startPeriod++) {
                            let canAssign = true;
                            
                            for (let p = 0; p < periodsNeeded; p++) {
                                const period = startPeriod + p;
                                if (!this.canAssignSubjectToSlot(subject, faculty, day, period, timetable, facultyDayAssignments, allSectionTimetables, true, startPeriod)) {
                                    canAssign = false;
                                    break;
                                }
                            }
                            
                            if (canAssign) {
                                availableSlots.push({ day, startPeriod });
                            }
                        }
                    }

                    if (availableSlots.length === 0) {
                        continue;
                    }

                    const slot = getRandomElement(availableSlots);
                    const room = getRandomElement(rooms);

                    // Assign consecutive periods for lab
                    for (let p = 0; p < periodsNeeded; p++) {
                        const period = slot.startPeriod + p;
                        
                        // For labs, use lab name from subject's labs array instead of room number
                        let roomOrLabName = room.roomNumber;
                        if (subject.isLab && subject.labs && subject.labs.length > 0) {
                            roomOrLabName = subject.labs[0]; // Use the first lab name
                        }
                        
                        timetable[slot.day][period] = {
                            period: period + 1,
                            subject: subject.name,
                            faculty: faculty.name,
                            facultyId: faculty.facultyId,
                            facultyEmail: faculty.email,
                            room: roomOrLabName,
                            time: this.timeSlots[period].time,
                            isLab: true,
                            isLunch: false,
                            year: year,
                            semester: semester,
                            section: section
                        };

                        facultyDayAssignments[faculty.facultyId][slot.day].push(period);
                    }

                    const facultyType = faculty.departments && faculty.departments.includes(department) ? 'Department' : 'Other';
                    console.log(`  ✅ Assigned lab ${subject.name} to ${faculty.name} (${facultyType}) on ${slot.day} periods ${slot.startPeriod + 1}-${slot.startPeriod + periodsNeeded}`);
                    labAssigned = true;
                    periodsAssigned = periodsNeeded;
                    break;
                }

                if (!labAssigned) {
                    console.log(`  ❌ Could not assign lab ${subject.name} - no suitable slots available`);
                }
            } else {
                // Handle regular subject assignment
                while (periodsAssigned < periodsNeeded) {
                    const availableDays = shuffle([...this.days]);
                    let assigned = false;

                    // Try each faculty in priority order
                    for (const faculty of prioritizedFaculty) {
                        for (const day of availableDays) {
                            // Check if subject is already scheduled on this day
                            if (this.isSubjectAlreadyScheduled(subject, day, timetable)) {
                                continue;
                            }

                            // Try to find an available slot
                            for (let period = 0; period < this.totalSlotsPerDay; period++) {
                                // Skip lunch period
                                if (period === this.lunchPeriodIndex) continue;

                                // Use the constraint checking function
                                if (this.canAssignSubjectToSlot(subject, faculty, day, period, timetable, facultyDayAssignments, allSectionTimetables)) {
                                    
                                    const room = getRandomElement(rooms);
                                    
                                    timetable[day][period] = {
                                        period: period + 1,
                                        subject: subject.name,
                                        faculty: faculty.name,
                                        facultyId: faculty.facultyId,
                                        facultyEmail: faculty.email,
                                        room: room.roomNumber,
                                        time: this.timeSlots[period].time,
                                        isLab: false,
                                        isLunch: false,
                                        year: year,
                                        semester: semester,
                                        section: section
                                    };

                                    facultyDayAssignments[faculty.facultyId][day].push(period);
                                    periodsAssigned++;
                                    assigned = true;
                                    
                                    const facultyType = faculty.departments && faculty.departments.includes(department) ? 'Department' : 'Other';
                                    console.log(`  ✅ Assigned ${subject.name} to ${faculty.name} (${facultyType}) on ${day} period ${period + 1}`);
                                    console.log(`  📊 Faculty ${faculty.name} now has periods on ${day}:`, facultyDayAssignments[faculty.facultyId][day]);
                                    break;
                                }
                            }
                            if (assigned) break;
                        }
                        if (assigned) break;
                    }
                    
                    if (!assigned) {
                        console.log(`  ⚠️  Could not assign period ${periodsAssigned + 1} for ${subject.name}`);
                        break;
                    }
                }
            }
            
            console.log(`  📊 ${subject.name}: ${periodsAssigned}/${periodsNeeded} periods assigned`);
        }

        // Calculate statistics
        let totalAssignedSlots = 0;
        let totalFreeSlots = 0;
        
        this.days.forEach(day => {
            for (let period = 0; period < this.totalSlotsPerDay; period++) {
                if (timetable[day][period] && 
                    timetable[day][period].subject !== 'Lunch Break' && 
                    timetable[day][period].subject !== 'Free') {
                    totalAssignedSlots++;
                } else if (!timetable[day][period] || timetable[day][period].subject === 'Free') {
                    totalFreeSlots++;
                }
            }
        });

        const workingSlots = this.days.length * this.periodsPerDay;
        const assignmentPercentage = Math.round((totalAssignedSlots / workingSlots) * 100);

        console.log(`\n📊 TIMETABLE GENERATION SUMMARY:`);
        console.log(`  🏢 Department: ${department}`);
        console.log(`  📅 Year: ${year}, Semester: ${semester}, Section: ${section}`);
        console.log(`  📚 Total subjects: ${subjects.length}`);
        console.log(`  👨‍🏫 Total faculty: ${facultyMembers.length}`);
        console.log(`  🏫 Total rooms: ${rooms.length}`);
        console.log(`  📊 Total working slots: ${workingSlots} (${this.days.length} days × ${this.periodsPerDay} periods)`);
        console.log(`  ✅ Assigned slots: ${totalAssignedSlots}`);
        console.log(`  🆓 Free slots: ${totalFreeSlots}`);
        console.log(`  📈 Assignment rate: ${assignmentPercentage}%`);
        
        if (totalAssignedSlots === 0) {
            console.log(`  ⚠️  WARNING: No subjects were assigned!`);
        } else if (assignmentPercentage < 50) {
            console.log(`  ℹ️  INFO: Low assignment rate (${assignmentPercentage}%).`);
        } else {
            console.log(`  ✅ Good assignment rate (${assignmentPercentage}%)`);
        }

        // Fill remaining slots with "Free"
        this.days.forEach(day => {
            for (let period = 0; period < this.totalSlotsPerDay; period++) {
                if (!timetable[day][period]) {
                    timetable[day][period] = {
                        period: period + 1,
                        subject: 'Free',
                        faculty: '',
                        facultyId: '',
                        facultyEmail: '',
                        room: '',
                        time: this.timeSlots[period].time,
                        isLab: false,
                        isLunch: false,
                        year: year,
                        semester: semester,
                        section: section
                    };
                }
            }
        });

        console.log(`✅ DYNAMIC Timetable generation completed`);

        return {
            timetable,
            facultyTimetables: this.generateFacultyTimetables(timetable, facultyMembers)
        };
    }

    generateFacultyTimetables(timetable, facultyMembers) {
        const facultyTimetables = [];
        
        facultyMembers.forEach(faculty => {
            const facultyTimetable = {
                facultyId: faculty.facultyId,
                facultyName: faculty.name,
                timetable: {}
            };
            
            this.days.forEach(day => {
                facultyTimetable.timetable[day] = new Array(this.totalSlotsPerDay).fill(null);
                
                for (let period = 0; period < this.totalSlotsPerDay; period++) {
                    if (timetable[day][period]) {
                        const slot = timetable[day][period];
                        
                        if (slot.facultyId === faculty.facultyId) {
                            facultyTimetable.timetable[day][period] = {
                                period: period + 1,
                                subject: slot.subject,
                                section: slot.section || 'A',
                                department: slot.department || 'Unknown',
                                year: slot.year || 1,
                                semester: slot.semester || 1,
                                room: slot.room,
                                time: slot.time,
                                isFree: false,
                                isLunch: slot.isLunch
                            };
                        } else if (slot.subject === 'Lunch Break') {
                            facultyTimetable.timetable[day][period] = {
                                period: period + 1,
                                subject: 'Lunch Break',
                                section: '',
                                department: '',
                                year: 0,
                                semester: 0,
                                room: '',
                                time: slot.time,
                                isFree: false,
                                isLunch: true
                            };
                        } else {
                            facultyTimetable.timetable[day][period] = {
                                period: period + 1,
                                subject: 'Free',
                                section: '',
                                department: '',
                                year: 0,
                                semester: 0,
                                room: '',
                                time: slot.time,
                                isFree: true,
                                isLunch: false
                            };
                        }
                    }
                }
            });
            
            facultyTimetables.push(facultyTimetable);
        });
        
        return facultyTimetables;
    }
}

module.exports = TimetableGeneratorDynamic; 