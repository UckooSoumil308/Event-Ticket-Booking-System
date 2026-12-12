import { apiClient } from './client';
import type {
  CreateEventPayload,
  Event,
  ImportLiveEventsParams,
  ImportLiveEventsResult,
  SearchEventsParams,
  UpdateEventPayload,
} from './types';

export const eventsApi = {
  async getUpcomingEvents(): Promise<Event[]> {
    const { data } = await apiClient.get<{ events: Event[] }>('/events');
    return data.events;
  },

  async searchEvents(params: SearchEventsParams): Promise<Event[]> {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== ''
      )
    );
    const { data } = await apiClient.get<{ events: Event[] }>('/events/search', {
      params: cleanParams,
    });
    return data.events;
  },

  async createEvent(payload: CreateEventPayload): Promise<Event> {
    const { data } = await apiClient.post<{ event: Event }>('/events', payload);
    return data.event;
  },

  async updateEvent(id: string, payload: UpdateEventPayload): Promise<Event> {
    const { data } = await apiClient.put<{ event: Event }>(`/events/${id}`, payload);
    return data.event;
  },

  async deleteEvent(id: string): Promise<void> {
    await apiClient.delete(`/events/${id}`);
  },

  async addSeats(id: string, seats: number): Promise<Event> {
    const { data } = await apiClient.post<{ event: Event }>(
      `/events/${id}/add-seats`,
      { seats }
    );
    return data.event;
  },

  async importLiveEvents(
    params: ImportLiveEventsParams
  ): Promise<ImportLiveEventsResult> {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== ''
      )
    );
    const { data } = await apiClient.post<ImportLiveEventsResult>(
      '/events/import-live',
      cleanParams
    );
    return data;
  },
};
