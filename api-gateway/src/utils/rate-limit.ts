export const refillToken = (capacity: number, refillRate: number, data: any, minutes: number) => {
    const elapsedMinutes = Math.floor((Date.now() - data.lastRefillTime) / (1000 * 60));

    if (elapsedMinutes < minutes) {
        return data;
    }

    const tokensToAdd = elapsedMinutes * refillRate;
    const updatedTokens = Math.min(capacity, data.tokens + tokensToAdd);

    return {
        tokens: updatedTokens,
        lastRefillTime: data.lastRefillTime + elapsedMinutes * 60 * 1000,
    };
}

export const minusToken = (data: any) => {
    const updatedData = { ...data, tokens: data.tokens - 1 };
    return updatedData;
}
