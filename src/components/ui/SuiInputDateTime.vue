<template>
    <div :class="['sui-field-group', { 'sui-field-group--disabled': disabled, 'sui-field-group--invalid': showError }]">
        <label v-if="label" :id="`${uuid}-label`" :for="`${uuid}-input`" class="sui-input-label">
            {{ label }}
            <span v-if="isRequired" class="sui-field-required" aria-hidden="true">*</span>
        </label>

        <div class="sui-datetime-container">
            <SuiPopover
                ref="popoverRef"
                placement="bottom-start"
                :with-arrow="false"
                :unstyled="true"
                :aria-label="label || 'Datum und Uhrzeit wählen'"
            >
                <template #anchor="{ isOpen, toggle }">
                    <div :class="['sui-datetime-picker sui-input-wrapper', { 'is-clearable': clearable && hasValue }]">
                        <input
                            :id="`${uuid}-input`"
                            v-model="inputText"
                            type="text"
                            role="combobox"
                            aria-haspopup="dialog"
                            class="sui-input sui-datetime-input"
                            :placeholder="computedPlaceholder"
                            :disabled="disabled"
                            :readonly="mode === 'time' || selectionMode === 'range' || selectionMode === 'multiple'"
                            :aria-expanded="isOpen ? 'true' : 'false'"
                            :aria-controls="isOpen ? popoverRef?.popoverId : undefined"
                            :aria-labelledby="label ? `${uuid}-label` : undefined"
                            :aria-describedby="hint ? `${uuid}-hint` : undefined"
                            :aria-required="isRequired ? 'true' : undefined"
                            v-bind="$attrs"
                            @click="onInputClick(toggle)"
                            @change="onManualChange"
                            @keydown.down.prevent="openPanel"
                        />

                        <SuiButton
                            v-if="clearable && hasValue && !disabled"
                            icon="decline"
                            :icon-only="true"
                            :icon-only-unstyled="true"
                            size="normal"
                            class="sui-datetime-input-clear-btn"
                            @click.stop="onClearButtonClick"
                        />

                        <div v-if="showIcon" class="sui-datetime-input-adornments sui-datetime-input-adornments--main">
                            <SuiIcon :shape="iconShape" size="16" class="sui-input-icon" />
                        </div>
                    </div>
                </template>

                <template #default="{ close }">
                    <div :class="['sui-datetime-panel', { 'sui-datetime-panel--time-only': timeOnly }]">
                        <div
                            v-if="activeView === 'date' && !timeOnly"
                            :class="['sui-datetime-calendar', { 'is-multi-month': calendars.length > 1 }]"
                        >
                            <div
                                v-for="(cal, calIndex) in calendars"
                                :key="`${cal.year}-${cal.month}`"
                                class="sui-datetime-month-column"
                            >
                                <div class="sui-datetime-month-heading">
                                    <SuiButton
                                        v-if="calIndex === 0"
                                        :icon-only-unstyled="true"
                                        :icon-only="true"
                                        icon="arr_1left"
                                        data-pc-group-section="navigator"
                                        class="sui-datetime-navigator"
                                        @click.prevent="navigatePrevious"
                                    />

                                    <div class="sui-datetime-month-heading-label">
                                        <template v-if="calIndex === 0">
                                            <button
                                                type="button"
                                                class="sui-datetime-select-link sui-datetime-select-link--month"
                                                @click="activeView = 'month'"
                                            >
                                                {{ cal.monthLabel }}
                                            </button>
                                            <button
                                                type="button"
                                                class="sui-datetime-select-link sui-datetime-select-link--year"
                                                @click="openYearPickerForDate(cal.year, cal.month)"
                                            >
                                                {{ cal.year }}
                                            </button>
                                        </template>
                                        <template v-else>
                                            <span class="sui-datetime-month-heading-static">
                                                {{ cal.monthLabel }} {{ cal.year }}
                                            </span>
                                        </template>
                                    </div>

                                    <SuiButton
                                        v-if="calIndex === calendars.length - 1"
                                        :icon-only-unstyled="true"
                                        :icon-only="true"
                                        icon="arr_1right"
                                        data-pc-group-section="navigator"
                                        class="sui-datetime-navigator"
                                        @click.prevent="navigateNext"
                                    />
                                </div>

                                <table
                                    class="sui-datetime-table"
                                    role="grid"
                                    :aria-label="`${cal.monthLabel} ${cal.year}`"
                                >
                                    <thead class="sui-datetime-table-header">
                                        <tr class="sui-datetime-tr">
                                            <th
                                                v-if="showWeek"
                                                scope="col"
                                                class="sui-datetime-th sui-datetime-th--week"
                                            >
                                                <span class="sui-datetime-table-week-header">KW</span>
                                            </th>
                                            <th
                                                v-for="wd in weekdays"
                                                :key="wd"
                                                scope="col"
                                                class="sui-datetime-th"
                                            >
                                                {{ wd }}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody class="sui-datetime-table-body">
                                        <tr
                                            v-for="week in cal.weeks"
                                            :key="week.weekNumber"
                                            class="sui-datetime-tr"
                                        >
                                            <td
                                                v-if="showWeek"
                                                class="sui-datetime-td sui-datetime-td--week"
                                            >
                                                <span class="sui-datetime-kw">{{ week.weekNumber }}</span>
                                            </td>
                                            <td
                                                v-for="day in week.days"
                                                :key="day.date.toISOString()"
                                                class="sui-datetime-td"
                                            >
                                                <button
                                                    type="button"
                                                    :class="[
                                                        'sui-datetime-day',
                                                        {
                                                            'is-today': day.isToday,
                                                            'is-selected': day.isSelected,
                                                            'is-range-start': day.isRangeStart,
                                                            'is-range-end': day.isRangeEnd,
                                                            'is-disabled': day.isDisabled,
                                                            'is-other-month': day.isOtherMonth,
                                                        },
                                                    ]"
                                                    :disabled="day.isDisabled"
                                                    @click="onDaySelected(day, close)"
                                                >
                                                    {{ day.dayNumber }}
                                                </button>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <template v-else-if="!timeOnly">
                            <div class="sui-datetime-panel-header">
                                <SuiButton
                                    :icon-only-unstyled="true"
                                    :icon-only="true"
                                    icon="arr_1left"
                                    data-pc-group-section="navigator"
                                    class="sui-datetime-navigator"
                                    @click.prevent="navigatePrevious"
                                />

                                <span class="sui-datetime-select-link sui-datetime-select-link--year">
                                    <template v-if="activeView === 'month'">
                                        {{ calendars[0]?.year }}
                                    </template>
                                    <template v-else>
                                        {{ yearPageStart }} – {{ yearPageStart + 11 }}
                                    </template>
                                </span>

                                <SuiButton
                                    :icon-only-unstyled="true"
                                    :icon-only="true"
                                    icon="arr_1right"
                                    data-pc-group-section="navigator"
                                    class="sui-datetime-navigator"
                                    @click.prevent="navigateNext"
                                />
                            </div>

                            <div v-if="activeView === 'month'" class="sui-datetime-month-list">
                                <button
                                    v-for="m in monthItems"
                                    :key="m.index"
                                    type="button"
                                    :class="[
                                        'sui-datetime-month',
                                        { 'is-selected': m.isSelected, 'is-disabled': m.isDisabled },
                                    ]"
                                    :disabled="m.isDisabled"
                                    @click="onMonthSelected(m.index, close)"
                                >
                                    {{ m.label }}
                                </button>
                            </div>

                            <div v-else-if="activeView === 'year'" class="sui-datetime-year-list">
                                <button
                                    v-for="y in yearItems"
                                    :key="y.year"
                                    type="button"
                                    :class="[
                                        'sui-datetime-year',
                                        { 'is-selected': y.isSelected, 'is-disabled': y.isDisabled },
                                    ]"
                                    :disabled="y.isDisabled"
                                    @click="onYearSelected(y.year, close)"
                                >
                                    {{ y.year }}
                                </button>
                            </div>
                        </template>

                        <div
                            v-if="includeTime && selectionMode === 'range'"
                            class="sui-datetime-range-time-pickers"
                        >
                            <div class="sui-datetime-range-time-section">
                                <div class="sui-datetime-range-time-title">
                                    Startzeit
                                    <span v-if="rangeStartLabel" class="sui-datetime-range-time-date">
                                        ({{ rangeStartLabel }})
                                    </span>
                                </div>
                                <div class="sui-datetime-time-picker sui-datetime-time-picker--compact">
                                    <div class="sui-datetime-time-unit sui-datetime-time-unit--hour">
                                        <button
                                            type="button"
                                            class="sui-datetime-time-btn sui-datetime-time-btn--inc"
                                            aria-label="Startstunde erhöhen"
                                            @click="onTimeAdjusted('hour', 1, 'start')"
                                        >
                                            <SuiIcon shape="arr_1up" />
                                        </button>
                                        <span>{{ formattedHours }}</span>
                                        <button
                                            type="button"
                                            class="sui-datetime-time-btn sui-datetime-time-btn--dec"
                                            aria-label="Startstunde verringern"
                                            @click="onTimeAdjusted('hour', -1, 'start')"
                                        >
                                            <SuiIcon shape="arr_1down" />
                                        </button>
                                    </div>

                                    <span class="sui-datetime-time-separator">:</span>

                                    <div class="sui-datetime-time-unit sui-datetime-time-unit--minute">
                                        <button
                                            type="button"
                                            class="sui-datetime-time-btn sui-datetime-time-btn--inc"
                                            aria-label="Startminute erhöhen"
                                            @click="onTimeAdjusted('minute', 1, 'start')"
                                        >
                                            <SuiIcon shape="arr_1up" />
                                        </button>
                                        <span>{{ String(startTime.minutes).padStart(2, '0') }}</span>
                                        <button
                                            type="button"
                                            class="sui-datetime-time-btn sui-datetime-time-btn--dec"
                                            aria-label="Startminute verringern"
                                            @click="onTimeAdjusted('minute', -1, 'start')"
                                        >
                                            <SuiIcon shape="arr_1down" />
                                        </button>
                                    </div>

                                    <template v-if="showSeconds">
                                        <span class="sui-datetime-time-separator">:</span>
                                        <div class="sui-datetime-time-unit sui-datetime-time-unit--second">
                                            <button
                                                type="button"
                                                class="sui-datetime-time-btn sui-datetime-time-btn--inc"
                                                aria-label="Startsekunde erhöhen"
                                                @click="onTimeAdjusted('second', 1, 'start')"
                                            >
                                                <SuiIcon shape="arr_1up" />
                                            </button>
                                            <span>{{ String(startTime.seconds).padStart(2, '0') }}</span>
                                            <button
                                                type="button"
                                                class="sui-datetime-time-btn sui-datetime-time-btn--dec"
                                                aria-label="Startsekunde verringern"
                                                @click="onTimeAdjusted('second', -1, 'start')"
                                            >
                                                <SuiIcon shape="arr_1down" />
                                            </button>
                                        </div>
                                    </template>

                                    <span v-if="hourFormat === '12'" class="sui-datetime-ampm">{{ amPmPeriod }}</span>
                                </div>
                            </div>

                            <div class="sui-datetime-range-time-section">
                                <div class="sui-datetime-range-time-title">
                                    Endzeit
                                    <span v-if="rangeEndLabel" class="sui-datetime-range-time-date">
                                        ({{ rangeEndLabel }})
                                    </span>
                                </div>
                                <div class="sui-datetime-time-picker sui-datetime-time-picker--compact">
                                    <div class="sui-datetime-time-unit sui-datetime-time-unit--hour">
                                        <button
                                            type="button"
                                            class="sui-datetime-time-btn sui-datetime-time-btn--inc"
                                            aria-label="Endstunde erhöhen"
                                            @click="onTimeAdjusted('hour', 1, 'end')"
                                        >
                                            <SuiIcon shape="arr_1up" />
                                        </button>
                                        <span>{{ formattedEndHours }}</span>
                                        <button
                                            type="button"
                                            class="sui-datetime-time-btn sui-datetime-time-btn--dec"
                                            aria-label="Endstunde verringern"
                                            @click="onTimeAdjusted('hour', -1, 'end')"
                                        >
                                            <SuiIcon shape="arr_1down" />
                                        </button>
                                    </div>

                                    <span class="sui-datetime-time-separator">:</span>

                                    <div class="sui-datetime-time-unit sui-datetime-time-unit--minute">
                                        <button
                                            type="button"
                                            class="sui-datetime-time-btn sui-datetime-time-btn--inc"
                                            aria-label="Endminute erhöhen"
                                            @click="onTimeAdjusted('minute', 1, 'end')"
                                        >
                                            <SuiIcon shape="arr_1up" />
                                        </button>
                                        <span>{{ String(endTime.minutes).padStart(2, '0') }}</span>
                                        <button
                                            type="button"
                                            class="sui-datetime-time-btn sui-datetime-time-btn--dec"
                                            aria-label="Endminute verringern"
                                            @click="onTimeAdjusted('minute', -1, 'end')"
                                        >
                                            <SuiIcon shape="arr_1down" />
                                        </button>
                                    </div>

                                    <template v-if="showSeconds">
                                        <span class="sui-datetime-time-separator">:</span>
                                        <div class="sui-datetime-time-unit sui-datetime-time-unit--second">
                                            <button
                                                type="button"
                                                class="sui-datetime-time-btn sui-datetime-time-btn--inc"
                                                aria-label="Endsekunde erhöhen"
                                                @click="onTimeAdjusted('second', 1, 'end')"
                                            >
                                                <SuiIcon shape="arr_1up" />
                                            </button>
                                            <span>{{ String(endTime.seconds).padStart(2, '0') }}</span>
                                            <button
                                                type="button"
                                                class="sui-datetime-time-btn sui-datetime-time-btn--dec"
                                                aria-label="Endsekunde verringern"
                                                @click="onTimeAdjusted('second', -1, 'end')"
                                            >
                                                <SuiIcon shape="arr_1down" />
                                            </button>
                                        </div>
                                    </template>

                                    <span v-if="hourFormat === '12'" class="sui-datetime-ampm">{{ endAmPmPeriod }}</span>
                                </div>
                            </div>
                        </div>

                        <div v-else-if="includeTime" class="sui-datetime-time-picker">
                            <div class="sui-datetime-time-unit sui-datetime-time-unit--hour">
                                <button
                                    type="button"
                                    class="sui-datetime-time-btn sui-datetime-time-btn--inc"
                                    aria-label="Stunde erhöhen"
                                    @click="onTimeAdjusted('hour', 1, 'start')"
                                >
                                    <SuiIcon shape="arr_1up" />
                                </button>
                                <span>{{ formattedHours }}</span>
                                <button
                                    type="button"
                                    class="sui-datetime-time-btn sui-datetime-time-btn--dec"
                                    aria-label="Stunde verringern"
                                    @click="onTimeAdjusted('hour', -1, 'start')"
                                >
                                    <SuiIcon shape="arr_1down" />
                                </button>
                            </div>

                            <span class="sui-datetime-time-separator">:</span>

                            <div class="sui-datetime-time-unit sui-datetime-time-unit--minute">
                                <button
                                    type="button"
                                    class="sui-datetime-time-btn sui-datetime-time-btn--inc"
                                    aria-label="Minute erhöhen"
                                    @click="onTimeAdjusted('minute', 1, 'start')"
                                >
                                    <SuiIcon shape="arr_1up" />
                                </button>
                                <span>{{ String(startTime.minutes).padStart(2, '0') }}</span>
                                <button
                                    type="button"
                                    class="sui-datetime-time-btn sui-datetime-time-btn--dec"
                                    aria-label="Minute verringern"
                                    @click="onTimeAdjusted('minute', -1, 'start')"
                                >
                                    <SuiIcon shape="arr_1down" />
                                </button>
                            </div>

                            <template v-if="showSeconds">
                                <span class="sui-datetime-time-separator">:</span>
                                <div class="sui-datetime-time-unit sui-datetime-time-unit--second">
                                    <button
                                        type="button"
                                        class="sui-datetime-time-btn sui-datetime-time-btn--inc"
                                        aria-label="Sekunde erhöhen"
                                        @click="onTimeAdjusted('second', 1, 'start')"
                                    >
                                        <SuiIcon shape="arr_1up" />
                                    </button>
                                    <span>{{ String(startTime.seconds).padStart(2, '0') }}</span>
                                    <button
                                        type="button"
                                        class="sui-datetime-time-btn sui-datetime-time-btn--dec"
                                        aria-label="Sekunde verringern"
                                        @click="onTimeAdjusted('second', -1, 'start')"
                                    >
                                        <SuiIcon shape="arr_1down" />
                                    </button>
                                </div>
                            </template>

                            <span v-if="hourFormat === '12'" class="sui-datetime-ampm">{{ amPmPeriod }}</span>
                        </div>

                        <div v-if="isButtonBarVisible" class="sui-datetime-buttonbar">
                            <slot
                                name="buttonbar"
                                :today-callback="() => onTodayClicked(close)"
                                :clear-callback="() => onClearBarClicked(close)"
                            >
                                <SuiButton v-if="showToday" variant="text" @click.prevent="onTodayClicked(close)">
                                    Heute
                                </SuiButton>
                                <SuiButton v-if="showClear" variant="text" @click.prevent="onClearBarClicked(close)">
                                    Leeren
                                </SuiButton>
                            </slot>
                        </div>
                    </div>
                </template>
            </SuiPopover>

            <span v-if="showError" :id="`${uuid}-error`" class="sui-input-error-message">
                {{ internalError }}
            </span>
            <span v-if="!showError && hint !== ''" :id="`${uuid}-hint`" class="sui-input-hint">
                {{ hint }}
            </span>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, useId, inject, onMounted, onBeforeUnmount, useSlots } from 'vue';
import * as v from 'valibot';
import SuiPopover from './SuiPopover.vue';
import SuiButton from './SuiButton.vue';
import SuiIcon from './SuiIcon.vue';

import { useDatePicker } from './../../composables';

defineOptions({
    name: 'SuiInputDateTime',
    isSuiFormField: true,
    inheritAttrs: false,
});

const slots = useSlots();
const emit = defineEmits(['change', 'input']);

const props = defineProps({
    label: { type: String, default: '' },
    required: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    hint: { type: String, default: '' },
    rules: { type: [Object, Array], default: () => [] },
    baseSchema: {
        type: Function,
        default: () => v.any(),
    },
    placeholder: { type: String, default: '' },
    icon: { type: String, default: null },
    showIcon: { type: Boolean, default: true },
    clearable: { type: Boolean, default: false },
    mode: {
        type: String,
        default: 'date',
        validator: (v) => ['date', 'datetime', 'time', 'month', 'year'].includes(v),
    },
    selectionMode: { type: String, default: 'single' },
    maxDateCount: { type: Number, default: null },
    stepHour: { type: Number, default: 1 },
    stepMinute: { type: Number, default: 5 },
    stepSecond: { type: Number, default: 1 },
    showSeconds: { type: Boolean, default: false },
    hourFormat: { type: String, default: '24' },
    minDate: { type: Date, default: null },
    maxDate: { type: Date, default: null },
    disabledDates: { type: Array, default: null },
    disabledDays: { type: Array, default: null },
    showToday: { type: Boolean, default: false },
    showClear: { type: Boolean, default: false },
    showWeek: { type: Boolean, default: true },
    numberOfMonths: { type: Number, default: 1 },
});

const uuid = useId();
const popoverRef = ref(null);
const model = defineModel({ type: [Date, Array, String], default: null });

const internalError = ref('');
const wasValidated = ref(false);
const showError = computed(() => wasValidated.value && Boolean(internalError.value));
const isRequired = computed(() => props.required);

const timeOnly = computed(() => props.mode === 'time');
const includeTime = computed(() => props.mode === 'datetime' || props.mode === 'time');

const isButtonBarVisible = computed(() => {
    return props.showToday || props.showClear || Boolean(slots.buttonbar);
});

const formatShortDate = (d) => {
    if (!(d instanceof Date) || Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const rangeStartLabel = computed(() => {
    if (props.selectionMode !== 'range' || !Array.isArray(model.value)) return '';
    return formatShortDate(model.value[0]);
});

const rangeEndLabel = computed(() => {
    if (props.selectionMode !== 'range' || !Array.isArray(model.value)) return '';
    return formatShortDate(model.value[1]);
});

const computedPlaceholder = computed(() => {
    if (props.selectionMode === 'range') {
        const start = model.value?.[0];
        const end = model.value?.[1];

        if (start && end) {
            const options = { day: '2-digit', month: '2-digit', year: 'numeric' };
            if (props.mode === 'datetime') {
                options.hour = '2-digit';
                options.minute = '2-digit';
                if (props.showSeconds) options.second = '2-digit';
            }
            return `${start.toLocaleDateString('de-DE', options)} - ${end.toLocaleDateString('de-DE', options)}`;
        }
        return 'Startdatum - Enddatum';
    }

    if (props.placeholder) return props.placeholder;
    if (props.mode === 'time') return props.showSeconds ? 'HH:MM:SS' : 'HH:MM';
    if (props.mode === 'datetime') return props.showSeconds ? 'TT.MM.JJJJ HH:MM:SS' : 'TT.MM.JJJJ HH:MM';
    if (props.mode === 'month') return 'MM.JJJJ';
    if (props.mode === 'year') return 'JJJJ';
    return 'TT.MM.JJJJ';
});

const iconShape = computed(() => {
    if (props.icon) return props.icon;
    if (timeOnly.value) return 'date';
    return 'schedule2';
});

const {
    weekdays,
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
} = useDatePicker(props, model, (eventName, payload) => {
    emit(eventName, payload);
    clearErrorOnChange();
});

const hasValue = computed(() => {
    if (!model.value) return false;
    if (Array.isArray(model.value)) return model.value.length > 0 && model.value[0] !== null;
    return model.value !== '';
});

const formContext = inject('SuiFormContext', null);

const reset = () => {
    internalError.value = '';
};

const validateField = () => {
    reset();
    if (!hasValue.value) {
        if (props.required) {
            internalError.value = 'Dieses Feld darf nicht leer sein.';
            return false;
        }
        return true;
    }

    if (!props.rules || (Array.isArray(props.rules) && props.rules.length === 0)) return true;
    const rulesArray = Array.isArray(props.rules) ? props.rules : [props.rules];

    try {
        for (const rule of rulesArray.filter(Boolean)) {
            v.parse(v.pipe(props.baseSchema(), rule), model.value);
        }
        return true;
    } catch (error) {
        if (error instanceof v.ValiError) {
            internalError.value = error.issues[0].message;
        }
        return false;
    }
};

const clearErrorOnChange = () => {
    emit('input', model.value);
    if (wasValidated.value && validateField()) {
        reset();
    }
};

const openPanel = () => {
    if (props.disabled) return;
    if (props.mode === 'month') activeView.value = 'month';
    else if (props.mode === 'year') activeView.value = 'year';
    else activeView.value = 'date';
    popoverRef.value?.open?.();
};

const onInputClick = (toggle) => {
    if (props.disabled) return;
    if (props.mode === 'month') activeView.value = 'month';
    else if (props.mode === 'year') activeView.value = 'year';
    else activeView.value = 'date';
    toggle();
};

const onManualChange = () => {
    parseManualInput();
    clearErrorOnChange();
};

const onDaySelected = (dayItem, close) => {
    selectDay(dayItem, close);
};

const onMonthSelected = (monthIndex, close) => {
    selectMonth(monthIndex, close);
};

const onYearSelected = (year, close) => {
    selectYear(year, close);
};

const onTimeAdjusted = (unit, delta, targetRole = 'start') => {
    adjustTimeUnit(unit, delta, targetRole);
};

const onTodayClicked = (close) => {
    selectToday(close);
};

const onClearBarClicked = (close) => {
    clearSelection(close);
    if (wasValidated.value) validateField();
};

const onClearButtonClick = () => {
    clearSelection();
    if (wasValidated.value) validateField();
};

const formInterface = {
    label: props.label,
    validate: () => {
        wasValidated.value = true;
        return validateField();
    },
    getError: () => internalError.value,
    focus: () => {
        const el = document.getElementById(`${uuid}-input`);
        el?.focus();
    },
    reset,
};

onMounted(() => formContext?.registerField(formInterface));
onBeforeUnmount(() => formContext?.unregisterField(formInterface));
</script>

<style lang="scss">
:root {
    --sui-dt-bg: var(--color--content-box-background, #ffffff);
    --sui-dt-border: var(--color--content-box-border, #d0d2d3);
    --sui-dt-text: var(--color--font-primary, #1d1f20);
    --sui-dt-text-secondary: var(--color--font-secondary, #6b7280);
    --sui-dt-primary: var(--color--highlight, #28497c);
    --sui-dt-primary-light: var(--color--highlight-light, #e8effa);
    --sui-dt-hover: var(--color--activity-background, #f3f4f6);
}

.sui-field-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
    max-width: 43em;
    margin-bottom: 1em;

    &--disabled {
        opacity: 0.6;
        pointer-events: none;
    }

    .sui-input-label {
        font-weight: 600;
        font-size: 14px;
        color: var(--color--font-primary);

        .sui-field-required {
            color: var(--color--danger, #b91c1c);
            margin-left: 2px;
        }
    }

    .sui-input-hint {
        font-size: 12px;
        color: var(--color--font-secondary);
        margin-top: 2px;
    }

    .sui-input-error-message {
        font-size: 12px;
        color: var(--color--danger, #b91c1c);
        margin-top: 2px;
    }

    &.sui-field-group--invalid {
        .sui-input {
            border-color: var(--color--danger, #b91c1c);
            background-color: var(--color--danger-surface, #fef2f2);
        }
    }
}

.sui-datetime-picker {
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
    max-width: 16em;

    .sui-datetime-input {
        width: 100%;
        padding: 8px 12px;
        padding-right: 32px;
        border: 1px solid var(--color--content-box-border, #d0d2d3);
        border-radius: 4px;
        transition: padding-right 0.2s ease;

        &:focus {
            outline: none;
            border-color: var(--color--highlight, #28497c);
        }
    }

    &.is-clearable {
        .sui-datetime-input {
            padding-right: 56px;
        }
    }

    .sui-datetime-input-clear-btn {
        position: absolute;
        right: 36px;
        padding: 0;
        background: transparent;
        border: none;
        cursor: pointer;
    }

    .sui-datetime-input-adornments {
        position: absolute;
        right: 16px;
        display: flex;
        align-items: center;
        pointer-events: none;
        color: var(--color--font-secondary);
    }
}

.sui-datetime-panel {
    background: var(--sui-dt-bg);
    border: 1px solid var(--sui-dt-border);
    border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    padding: 12px;
    margin-top: 4px;
    z-index: 1000;
    width: max-content;
    min-width: 256px;
    max-width: 100vw;
    box-sizing: border-box;

    .sui-datetime-panel-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 8px;
        padding-bottom: 8px;
        border-bottom: 1px solid var(--sui-dt-hover);

        .sui-datetime-select-link {
            background: none;
            border: none;
            padding: 2px 4px;
            min-width: unset;
            aspect-ratio: auto;
            font-weight: 700;
            font-size: 14px;
            color: var(--color--highlight);
        }

        .sui-datetime-navigator {
            margin: 0;
            justify-content: center;
            align-items: center;

            &:hover {
                background: var(--sui-dt-hover);
            }
        }
    }

    .sui-datetime-calendar {
        display: flex;
        flex-direction: row;
        align-items: stretch;
        justify-content: flex-start;
        gap: 24px;
    }

    .sui-datetime-month-column {
        display: flex;
        flex-direction: column;
        min-width: 248px;
    }

    .sui-datetime-month-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        min-height: 32px;
        margin-bottom: 6px;
        padding-bottom: 6px;
        border-bottom: 1px solid var(--sui-dt-hover);

        .sui-datetime-month-heading-label {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            flex: 1;
        }

        .sui-datetime-select-link {
            background: none;
            border: none;
            padding: 2px 4px;
            font-weight: 700;
            font-size: 14px;
            color: var(--color--highlight);
            cursor: pointer;

            &:hover:not(:disabled) {
                background: none;
                color: var(--color--highlight-hover);
                text-decoration: underline;
            }
        }

        .sui-datetime-month-heading-static {
            font-weight: 700;
            font-size: 14px;
            color: var(--sui-dt-text);
        }

        .sui-datetime-navigator {
            margin: 0;
            justify-content: center;
            align-items: center;

            &:hover {
                background: var(--sui-dt-hover);
            }
        }
    }
}

.sui-datetime-table {
    width: 100%;
    border-collapse: collapse;
    border-spacing: 0 4px;
    margin-top: 4px;

    .sui-datetime-th {
        font-size: 11px;
        font-weight: 700;
        color: var(--sui-dt-text-secondary);
        padding: 6px 0;
        text-align: center;
        width: calc((100% - 28px) / 7);
    }

    .sui-datetime-th--week {
        padding-right: 8px;
        border-right: 1px solid var(--sui-dt-hover);
    }

    .sui-datetime-td {
        padding: 0;
        text-align: center;
    }

    .sui-datetime-td--week {
        padding-right: 12px;
        border-right: 1px solid var(--sui-dt-hover);
    }

    .sui-datetime-kw,
    .sui-datetime-day {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 36px;
        font-size: 13px;
    }

    .sui-datetime-kw {
        color: var(--sui-dt-text-secondary);
    }

    .sui-datetime-day {
        width: 36px;
        font-weight: 500;
        cursor: pointer;
        color: var(--sui-dt-text);
        background: transparent;
        border: none;
        border-radius: 4px;
        transition: background-color 0.15s, color 0.15s;

        &:hover {
            background: var(--sui-dt-hover);
        }

        &.is-today {
            border: 1px solid var(--sui-dt-primary);
            font-weight: 700;
            color: var(--sui-dt-primary);
        }

        &.is-selected {
            background: var(--sui-dt-primary);
            color: #ffffff;
            font-weight: 600;
        }

        &.is-other-month,
        &.is-disabled {
            color: var(--sui-dt-text-secondary);
            opacity: 0.35;
        }

        &.is-disabled {
            cursor: not-allowed;
            pointer-events: none;
        }
    }
}

.sui-datetime-range-time-pickers {
    display: flex;
    gap: 16px;
    justify-content: space-between;
    flex-wrap: wrap;
    border-top: 1px solid var(--sui-dt-border-light, #eaeaea);
    padding-top: 10px;
    margin-top: 12px;

    .sui-datetime-range-time-section {
        flex: 1 1 120px;
        display: flex;
        flex-direction: column;
        align-items: center;
    }

    .sui-datetime-range-time-title {
        font-size: 12px;
        font-weight: 700;
        color: var(--sui-dt-text);
        margin-bottom: 4px;
    }

    .sui-datetime-range-time-date {
        font-weight: 500;
        color: var(--sui-dt-text-secondary);
    }

    .sui-datetime-time-picker--compact {
        border-top: none;
        padding-top: 0;
        margin-top: 0;
        gap: 6px;
    }
}

.sui-datetime-time-picker {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 12px;
    border-top: 1px solid var(--sui-dt-border-light, #eaeaea);
    padding-top: 12px;
    margin-top: 12px;

    .sui-datetime-time-unit {
        display: flex;
        flex-direction: column;
        align-items: center;

        span {
            font-size: 16px;
            padding: 4px 0;
            min-width: 24px;
            text-align: center;
        }
    }

    .sui-datetime-time-btn {
        background: transparent;
        border: none;
        cursor: pointer;
        padding: 4px 8px;
        border-radius: 4px;
        color: var(--color--highlight);

        &:hover {
            background: var(--sui-dt-hover);
        }
    }
}

.sui-datetime-panel--time-only .sui-datetime-time-picker {
    border: none;
    padding-top: 0;
    margin-top: 0;
}

.sui-datetime-month-list,
.sui-datetime-year-list {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    padding: 8px 0;
    margin-top: 8px;
}

.sui-datetime-month,
.sui-datetime-year {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 8px 4px;
    font-size: 13px;
    font-weight: 500;
    border: none;
    background: transparent;
    border-radius: 4px;
    cursor: pointer;
    color: var(--sui-dt-text);
    transition: background-color 0.15s, color 0.15s;

    &:hover {
        background: var(--sui-dt-hover);
    }

    &.is-selected {
        background: var(--sui-dt-primary);
        color: #ffffff;
        font-weight: 600;
    }

    &.is-disabled {
        color: var(--sui-dt-text-secondary);
        opacity: 0.35;
        cursor: not-allowed;
        pointer-events: none;
    }
}

.sui-datetime-year-list {
    grid-template-columns: repeat(4, 1fr);
    max-height: 200px;
    overflow-y: auto;
}

.sui-datetime-buttonbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 0 0 0;
    margin-top: 8px;
    border-top: 1px solid var(--sui-dt-border-light, #eaeaea);

    & > button:only-child {
        margin-left: auto;
    }
}
</style>