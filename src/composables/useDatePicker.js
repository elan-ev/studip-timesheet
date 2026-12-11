import { ref, computed, watch } from 'vue';

const WEEKDAYS_DE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const MONTHS_SHORT_DE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const MONTHS_LONG_DE = [
    'Januar',
    'Februar',
    'März',
    'April',
    'Mai',
    'Juni',
    'Juli',
    'August',
    'September',
    'Oktober',
    'November',
    'Dezember',
];

export function startOfDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
}

export function isSameDay(a, b) {
    if (!a || !b) return false;
    const da = new Date(a);
    const db = new Date(b);
    return (
        da.getFullYear() === db.getFullYear() &&
        da.getMonth() === db.getMonth() &&
        da.getDate() === db.getDate()
    );
}

export function getISOWeekNumber(date) {
    const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = target.getUTCDay() || 7;
    target.setUTCDate(target.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
    return Math.ceil(((target - yearStart) / 86400000 + 1) / 7);
}

const createTimePart = (dateObj) => {
    if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) {
        return { hours: 0, minutes: 0, seconds: 0 };
    }
    return {
        hours: dateObj.getHours(),
        minutes: dateObj.getMinutes(),
        seconds: dateObj.getSeconds(),
    };
};

export function useDatePicker(props, model, emit) {
    const today = computed(() => startOfDay(new Date()));

    const getInitialAnchorDate = () => {
        const val = model.value;
        if (val instanceof Date && !Number.isNaN(val.getTime())) return new Date(val);
        if (Array.isArray(val) && val[0] instanceof Date && !Number.isNaN(val[0].getTime())) {
            return new Date(val[0]);
        }
        if (props.minDate instanceof Date && !Number.isNaN(props.minDate.getTime())) {
            return new Date(props.minDate);
        }
        return new Date();
    };

    const anchorDate = ref(getInitialAnchorDate());
    const activeView = ref('date');
    const inputText = ref('');
    const yearPageStart = ref(Math.floor(getInitialAnchorDate().getFullYear() / 12) * 12);

    const startTime = ref({ hours: 0, minutes: 0, seconds: 0 });
    const endTime = ref({ hours: 23, minutes: 55, seconds: 0 });

    const syncTimesFromModel = (val) => {
        if (Array.isArray(val)) {
            if (val[0] instanceof Date && !Number.isNaN(val[0].getTime())) {
                startTime.value = createTimePart(val[0]);
            }
            if (val[1] instanceof Date && !Number.isNaN(val[1].getTime())) {
                endTime.value = createTimePart(val[1]);
            }
            return;
        }
        if (val instanceof Date && !Number.isNaN(val.getTime())) {
            startTime.value = createTimePart(val);
        }
    };

    const applyTimeObjectToDate = (dateObj, timeObj) => {
        const result = new Date(dateObj);
        if (props.mode === 'time') {
            const base = new Date();
            result.setFullYear(base.getFullYear(), base.getMonth(), base.getDate());
        }
        result.setHours(
            timeObj.hours,
            timeObj.minutes,
            props.showSeconds ? timeObj.seconds : 0,
            0
        );
        return result;
    };

    const pad2 = (n) => String(n).padStart(2, '0');

    const formatTimeForPart = (timeObj) => {
        let rawHours = timeObj.hours;
        let suffix = '';
        if (props.hourFormat === '12') {
            suffix = rawHours >= 12 ? ' PM' : ' AM';
            rawHours = rawHours % 12 || 12;
        }
        const hourStr = props.hourFormat === '12' ? String(rawHours) : pad2(rawHours);
        const minuteStr = pad2(timeObj.minutes);
        const secondStr = props.showSeconds ? `:${pad2(timeObj.seconds)}` : '';
        return `${hourStr}:${minuteStr}${secondStr}${suffix}`;
    };

    const formatSingleDate = (dateObj, explicitTimeObj = null) => {
        if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) return '';
        const day = pad2(dateObj.getDate());
        const month = pad2(dateObj.getMonth() + 1);
        const year = String(dateObj.getFullYear());

        if (props.mode === 'year') return year;
        if (props.mode === 'month') return `${month}.${year}`;

        const datePart = `${day}.${month}.${year}`;
        if (props.mode === 'datetime' || props.mode === 'time') {
            const timePart = formatTimeForPart(explicitTimeObj || createTimePart(dateObj));
            return props.mode === 'time' ? timePart : `${datePart} ${timePart}`;
        }

        return datePart;
    };

    const formatModelValue = (val) => {
        if (!val) return '';
        if (Array.isArray(val)) {
            if (props.selectionMode === 'range') {
                const startStr = val[0] ? formatSingleDate(val[0], startTime.value) : '';
                const endStr = val[1] ? formatSingleDate(val[1], endTime.value) : '';
                if (startStr && endStr) return `${startStr} - ${endStr}`;
                if (startStr) return `${startStr} - `;
                return '';
            }
            return val
                .filter(Boolean)
                .map((item) => formatSingleDate(item))
                .join(', ');
        }
        return formatSingleDate(val, startTime.value);
    };

    watch(
        model,
        (newVal) => {
            inputText.value = formatModelValue(newVal);
            syncTimesFromModel(newVal);
            if (newVal instanceof Date && !Number.isNaN(newVal.getTime())) {
                anchorDate.value = new Date(newVal);
                yearPageStart.value = Math.floor(newVal.getFullYear() / 12) * 12;
            } else if (Array.isArray(newVal) && newVal[0] instanceof Date && !Number.isNaN(newVal[0].getTime())) {
                anchorDate.value = new Date(newVal[0]);
                yearPageStart.value = Math.floor(newVal[0].getFullYear() / 12) * 12;
            }
        },
        { immediate: true, deep: true }
    );

    watch(
        () => props.mode,
        (newMode) => {
            if (newMode === 'month') {
                activeView.value = 'month';
            } else if (newMode === 'year') {
                activeView.value = 'year';
            } else {
                activeView.value = 'date';
            }
            inputText.value = formatModelValue(model.value);
        },
        { immediate: true }
    );

    const isDateDisabled = (dateObj) => {
        if (!dateObj || Number.isNaN(dateObj.getTime())) return true;
        const dayStart = startOfDay(dateObj);

        if (props.minDate instanceof Date && !Number.isNaN(props.minDate.getTime())) {
            if (dayStart < startOfDay(props.minDate)) return true;
        }
        if (props.maxDate instanceof Date && !Number.isNaN(props.maxDate.getTime())) {
            if (dayStart > startOfDay(props.maxDate)) return true;
        }
        if (Array.isArray(props.disabledDays) && props.disabledDays.includes(dateObj.getDay())) {
            return true;
        }
        if (Array.isArray(props.disabledDates) && props.disabledDates.some((d) => isSameDay(d, dateObj))) {
            return true;
        }
        return false;
    };

    const isDateSelected = (dateObj) => {
        const val = model.value;
        if (!val) return false;
        if (Array.isArray(val)) {
            if (props.selectionMode === 'range') {
                const [start, end] = val;
                if (start && end) {
                    const s = startOfDay(start).getTime();
                    const e = startOfDay(end).getTime();
                    const cur = startOfDay(dateObj).getTime();
                    return cur >= Math.min(s, e) && cur <= Math.max(s, e);
                }
                return Boolean(start && isSameDay(start, dateObj));
            }
            return val.some((item) => isSameDay(item, dateObj));
        }
        return isSameDay(val, dateObj);
    };

    const isRangeStart = (dateObj) => {
        if (props.selectionMode !== 'range' || !Array.isArray(model.value) || !model.value[0]) return false;
        return isSameDay(model.value[0], dateObj);
    };

    const isRangeEnd = (dateObj) => {
        if (props.selectionMode !== 'range' || !Array.isArray(model.value) || !model.value[1]) return false;
        return isSameDay(model.value[1], dateObj);
    };

    const buildMonthCalendar = (baseYear, baseMonth) => {
        const firstWeekdayIndex = (new Date(baseYear, baseMonth, 1).getDay() + 6) % 7;
        const gridStart = new Date(baseYear, baseMonth, 1 - firstWeekdayIndex);

        const weeks = [];
        for (let w = 0; w < 6; w++) {
            const days = [];
            for (let d = 0; d < 7; d++) {
                const cellDate = new Date(
                    gridStart.getFullYear(),
                    gridStart.getMonth(),
                    gridStart.getDate() + w * 7 + d
                );
                days.push({
                    date: cellDate,
                    dayNumber: cellDate.getDate(),
                    isOtherMonth: cellDate.getMonth() !== baseMonth || cellDate.getFullYear() !== baseYear,
                    isToday: isSameDay(cellDate, today.value),
                    isSelected: isDateSelected(cellDate),
                    isRangeStart: isRangeStart(cellDate),
                    isRangeEnd: isRangeEnd(cellDate),
                    isDisabled: isDateDisabled(cellDate),
                });
            }
            weeks.push({
                weekNumber: getISOWeekNumber(days[3].date),
                days,
            });
        }

        return {
            year: baseYear,
            month: baseMonth,
            monthLabel: MONTHS_LONG_DE[baseMonth],
            weeks,
        };
    };

    const calendars = computed(() => {
        const count = Math.max(1, Number(props.numberOfMonths) || 1);
        const result = [];
        const startYear = anchorDate.value.getFullYear();
        const startMonth = anchorDate.value.getMonth();

        for (let i = 0; i < count; i++) {
            const target = new Date(startYear, startMonth + i, 1);
            result.push(buildMonthCalendar(target.getFullYear(), target.getMonth()));
        }
        return result;
    });

    const monthItems = computed(() => {
        const currentYear = anchorDate.value.getFullYear();
        const selectedVal = model.value;
        return MONTHS_SHORT_DE.map((label, index) => {
            const candidate = new Date(currentYear, index, 1);
            const isSelected =
                selectedVal instanceof Date &&
                selectedVal.getFullYear() === currentYear &&
                selectedVal.getMonth() === index;
            const disabled =
                (props.minDate instanceof Date &&
                    new Date(currentYear, index + 1, 0) < startOfDay(props.minDate)) ||
                (props.maxDate instanceof Date && candidate > startOfDay(props.maxDate));

            return {
                index,
                label,
                fullLabel: MONTHS_LONG_DE[index],
                isSelected,
                isDisabled: disabled,
            };
        });
    });

    const yearItems = computed(() => {
        const start = yearPageStart.value;
        const selectedVal = model.value;
        return Array.from({ length: 12 }, (_, idx) => {
            const year = start + idx;
            const isSelected = selectedVal instanceof Date && selectedVal.getFullYear() === year;
            return {
                year,
                isSelected,
                isDisabled: false,
            };
        });
    });

    const navigatePrevious = () => {
        if (props.disabled) return;
        if (activeView.value === 'year') {
            yearPageStart.value -= 12;
            return;
        }
        if (activeView.value === 'month') {
            anchorDate.value = new Date(anchorDate.value.getFullYear() - 1, anchorDate.value.getMonth(), 1);
            return;
        }
        anchorDate.value = new Date(anchorDate.value.getFullYear(), anchorDate.value.getMonth() - 1, 1);
    };

    const navigateNext = () => {
        if (props.disabled) return;
        if (activeView.value === 'year') {
            yearPageStart.value += 12;
            return;
        }
        if (activeView.value === 'month') {
            anchorDate.value = new Date(anchorDate.value.getFullYear() + 1, anchorDate.value.getMonth(), 1);
            return;
        }
        anchorDate.value = new Date(anchorDate.value.getFullYear(), anchorDate.value.getMonth() + 1, 1);
    };

    const openYearPickerForDate = (year, month) => {
        anchorDate.value = new Date(year, month, 1);
        yearPageStart.value = Math.floor(year / 12) * 12;
        activeView.value = 'year';
    };

    const selectDay = (dayItem, closePopover) => {
        if (props.disabled || dayItem.isDisabled) return;

        if (props.selectionMode === 'range') {
            const current = Array.isArray(model.value) ? model.value.filter(Boolean) : [];
            if (current.length === 0 || current.length >= 2) {
                const firstDate = applyTimeObjectToDate(dayItem.date, startTime.value);
                model.value = [firstDate, null];
            } else {
                const firstExisting = current[0];
                if (startOfDay(dayItem.date).getTime() < startOfDay(firstExisting).getTime()) {
                    const nextStart = applyTimeObjectToDate(dayItem.date, startTime.value);
                    const nextEnd = applyTimeObjectToDate(firstExisting, endTime.value);
                    model.value = [nextStart, nextEnd];
                } else {
                    const nextStart = applyTimeObjectToDate(firstExisting, startTime.value);
                    const nextEnd = applyTimeObjectToDate(dayItem.date, endTime.value);
                    model.value = [nextStart, nextEnd];
                }
                if (props.mode === 'date' && typeof closePopover === 'function') {
                    closePopover();
                }
            }
            emit('change', model.value);
            return;
        }

        if (props.selectionMode === 'multiple') {
            const chosen = applyTimeObjectToDate(dayItem.date, startTime.value);
            const current = Array.isArray(model.value) ? [...model.value] : [];
            const existingIdx = current.findIndex((item) => isSameDay(item, chosen));
            if (existingIdx >= 0) {
                current.splice(existingIdx, 1);
            } else if (!props.maxDateCount || current.length < props.maxDateCount) {
                current.push(chosen);
            }
            model.value = current;
            emit('change', model.value);
            return;
        }

        const chosen = applyTimeObjectToDate(dayItem.date, startTime.value);
        model.value = chosen;
        emit('change', model.value);
        if (props.mode === 'date' && typeof closePopover === 'function') {
            closePopover();
        }
    };

    const selectMonth = (monthIndex, closePopover) => {
        if (props.disabled) return;
        const nextDate = new Date(anchorDate.value.getFullYear(), monthIndex, 1);
        anchorDate.value = nextDate;

        if (props.mode === 'month') {
            const picked = applyTimeObjectToDate(nextDate, startTime.value);
            model.value = picked;
            emit('change', picked);
            if (typeof closePopover === 'function') closePopover();
            return;
        }
        activeView.value = 'date';
    };

    const selectYear = (year, closePopover) => {
        if (props.disabled) return;
        const nextDate = new Date(year, anchorDate.value.getMonth(), 1);
        anchorDate.value = nextDate;

        if (props.mode === 'year') {
            const picked = new Date(year, 0, 1);
            model.value = picked;
            emit('change', picked);
            if (typeof closePopover === 'function') closePopover();
            return;
        }
        activeView.value = 'month';
    };

    const stepTimeObj = (targetRef, unit, delta) => {
        if (unit === 'hour') {
            const step = Math.max(1, Number(props.stepHour) || 1);
            targetRef.value = {
                ...targetRef.value,
                hours: (targetRef.value.hours + delta * step + 24) % 24,
            };
        } else if (unit === 'minute') {
            const step = Math.max(1, Number(props.stepMinute) || 1);
            targetRef.value = {
                ...targetRef.value,
                minutes: (targetRef.value.minutes + delta * step + 60) % 60,
            };
        } else if (unit === 'second') {
            const step = Math.max(1, Number(props.stepSecond) || 1);
            targetRef.value = {
                ...targetRef.value,
                seconds: (targetRef.value.seconds + delta * step + 60) % 60,
            };
        }
    };

    const adjustTimeUnit = (unit, delta, targetRole = 'start') => {
        if (props.disabled) return;

        if (props.selectionMode === 'range') {
            const isEnd = targetRole === 'end';
            const timeRef = isEnd ? endTime : startTime;
            stepTimeObj(timeRef, unit, delta);

            const currentArray = Array.isArray(model.value) ? [...model.value] : [null, null];
            if (!isEnd && currentArray[0] instanceof Date && !Number.isNaN(currentArray[0].getTime())) {
                currentArray[0] = applyTimeObjectToDate(currentArray[0], startTime.value);
                model.value = currentArray;
                emit('change', model.value);
            } else if (isEnd && currentArray[1] instanceof Date && !Number.isNaN(currentArray[1].getTime())) {
                currentArray[1] = applyTimeObjectToDate(currentArray[1], endTime.value);
                model.value = currentArray;
                emit('change', model.value);
            }
            return;
        }

        stepTimeObj(startTime, unit, delta);

        if (props.mode === 'time') {
            const updated = applyTimeObjectToDate(new Date(), startTime.value);
            model.value = updated;
            emit('change', updated);
        } else if (model.value instanceof Date && !Number.isNaN(model.value.getTime())) {
            const updated = applyTimeObjectToDate(model.value, startTime.value);
            model.value = updated;
            emit('change', updated);
        }
    };

    const formatHoursFor = (timeObj) => {
        if (props.hourFormat === '12') {
            return String(timeObj.hours % 12 || 12);
        }
        return pad2(timeObj.hours);
    };

    const formattedHours = computed(() => formatHoursFor(startTime.value));
    const formattedEndHours = computed(() => formatHoursFor(endTime.value));
    const amPmPeriod = computed(() => (startTime.value.hours >= 12 ? 'PM' : 'AM'));
    const endAmPmPeriod = computed(() => (endTime.value.hours >= 12 ? 'PM' : 'AM'));

    const selectToday = (closePopover) => {
        if (props.disabled) return;
        const baseNow = new Date();
        if (isDateDisabled(baseNow)) return;
        anchorDate.value = new Date(baseNow.getFullYear(), baseNow.getMonth(), 1);

        if (props.selectionMode === 'range') {
            const startDate = applyTimeObjectToDate(baseNow, startTime.value);
            const endDate = applyTimeObjectToDate(baseNow, endTime.value);
            model.value = [startDate, endDate];
        } else if (props.selectionMode === 'multiple') {
            model.value = [applyTimeObjectToDate(baseNow, startTime.value)];
        } else {
            model.value = applyTimeObjectToDate(baseNow, startTime.value);
        }
        emit('change', model.value);
        if (typeof closePopover === 'function') closePopover();
    };

    const clearSelection = (closePopover) => {
        if (props.disabled) return;
        model.value = props.selectionMode === 'multiple' || props.selectionMode === 'range' ? [] : null;
        inputText.value = '';
        emit('change', model.value);
        if (typeof closePopover === 'function') closePopover();
    };

    const parseManualInput = () => {
        const raw = inputText.value.trim();
        if (!raw) {
            clearSelection();
            return;
        }

        if (props.mode === 'time') {
            const match = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
            if (match) {
                const h = Math.min(23, Math.max(0, Number(match[1])));
                const m = Math.min(59, Math.max(0, Number(match[2])));
                const s = match[3] ? Math.min(59, Math.max(0, Number(match[3]))) : 0;
                startTime.value = { hours: h, minutes: m, seconds: s };
                const d = applyTimeObjectToDate(new Date(), startTime.value);
                model.value = d;
                emit('change', d);
            }
            return;
        }

        if (props.mode === 'year') {
            const yr = Number(raw);
            if (!Number.isNaN(yr) && yr >= 1000 && yr <= 9999) {
                const d = new Date(yr, 0, 1);
                model.value = d;
                emit('change', d);
            }
            return;
        }

        if (props.mode === 'month') {
            const match = raw.match(/^(\d{1,2})\.(\d{4})$/);
            if (match) {
                const mo = Math.min(12, Math.max(1, Number(match[1]))) - 1;
                const yr = Number(match[2]);
                const d = new Date(yr, mo, 1);
                model.value = d;
                emit('change', d);
            }
            return;
        }

        const dateTimeMatch = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
        if (dateTimeMatch) {
            const day = Number(dateTimeMatch[1]);
            const month = Number(dateTimeMatch[2]) - 1;
            const year = Number(dateTimeMatch[3]);
            const candidate = new Date(year, month, day);
            if (
                candidate.getFullYear() === year &&
                candidate.getMonth() === month &&
                candidate.getDate() === day &&
                !isDateDisabled(candidate)
            ) {
                if (dateTimeMatch[4] !== undefined) {
                    startTime.value = {
                        hours: Math.min(23, Math.max(0, Number(dateTimeMatch[4]))),
                        minutes: Math.min(59, Math.max(0, Number(dateTimeMatch[5]))),
                        seconds: dateTimeMatch[6] ? Math.min(59, Math.max(0, Number(dateTimeMatch[6]))) : 0,
                    };
                }
                const finalDate = applyTimeObjectToDate(candidate, startTime.value);
                model.value = finalDate;
                emit('change', finalDate);
            }
        }
    };

    return {
        weekdays: WEEKDAYS_DE,
        activeView,
        inputText,
        yearPageStart,
        startTime,
        endTime,
        formattedHours,
        formattedEndHours,
        amPmPeriod,
        endAmPmPeriod,
        calendars,
        monthItems,
        yearItems,
        navigatePrevious,
        navigateNext,
        openYearPickerForDate,
        selectDay,
        selectMonth,
        selectYear,
        adjustTimeUnit,
        selectToday,
        clearSelection,
        parseManualInput,
        formatSingleDate,
    };
}