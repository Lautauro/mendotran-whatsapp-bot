export function getTimeString(unixTime: number, hours?: boolean, minutes?: boolean, seconds?: boolean, milliseconds?: boolean): string {
    const date: Date = new Date(unixTime);
    const timeValues: number[] = [];
    let string: string = '';

    if (hours) { timeValues.push(date.getHours()); }
    if (minutes) { timeValues.push(date.getMinutes()); }
    if (seconds) { timeValues.push(date.getSeconds()); }
    if (milliseconds) { timeValues.push(date.getMilliseconds()); }

    timeValues.forEach((value, index) => {
        string += `${value < 10 ? '0' : ''}${value}`;

        if (index !== timeValues.length - 1) {
            if ((index < 2)) {
                string += ':';
            } else {
                string += '.';
            }
        }
    });

    return string;
}

export function currentDateToString(): string {
    const d = new Date();
    const fechaCompleta = d.toLocaleString('sv-SE', { timeZoneName: undefined });
    const ms = String(d.getMilliseconds()).padStart(3, '0');
    return `${fechaCompleta}.${ms}`;
}
