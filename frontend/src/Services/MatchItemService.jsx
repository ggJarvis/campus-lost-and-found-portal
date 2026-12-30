import axios from 'axios';

const MATCH_URL = '/lostfound/match';

export const getMyMatches = () => axios.get(`${MATCH_URL}/mine`, { withCredentials: true });

export const saveMatchItem = (matchItem) => {
    return axios.post(MATCH_URL, matchItem, {
        withCredentials: true
    });
};

export const getAllMatchItems = () => {
    return axios.get(MATCH_URL, {
        withCredentials: true
    });
};
