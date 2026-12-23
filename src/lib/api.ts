import type {
  HiscoreSnapshot,
  GetAllSnapshotsForUserResponse,
  GetSnapshotNearestTimestampResponse,
  CreateSnapshotRequest,
  CreateSnapshotResponse,
  GetSnapshotIntervalRequest,
  GetSnapshotIntervalResponse,
  GetAllUsersResponse,
  User,
  AggregationWindow,
  HiscoreDelta,
  GetLatestDeltaResponse,
  GetDeltaIntervalResponse,
  GetDeltaSummaryResponse,
  GetSnapshotWithDeltasResponse,
  GetAllGroupsResponse,
  Group,
  GetGroupRankHistoryResponse,
  GroupRankPoint,
  GetGroupProgressResponse,
  GroupProgress,
  GetGroupGoalsResponse,
  GroupGoal
} from '@/types/api';
import { decodeBinaryDeltaResponse } from './binaryProtocol';

const API_BASE_URL = 'https://api.hazelmere.xyz';

export interface ApiError {
  message: string;
  status: number;
  code?: string;
}

export class HazelmereApiClient {
  private baseUrl: string;
  private inFlightRequests: Map<string, Promise<GetSnapshotIntervalResponse>> = new Map();

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  private getIntervalCacheKey(
    userId: string,
    startTime: Date,
    endTime: Date,
    aggregationWindow?: AggregationWindow
  ): string {
    return `${userId}-${startTime.toISOString()}-${endTime.toISOString()}-${aggregationWindow || 'none'}`;
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      let message = `HTTP ${response.status}: ${response.statusText}`;
      
      try {
        const errorJson = JSON.parse(errorBody);
        if (errorJson.message) {
          message = errorJson.message;
        }
      } catch {
        if (errorBody) {
          message = errorBody;
        }
      }

      const error: ApiError = {
        message,
        status: response.status,
      };
      throw error;
    }

    const text = await response.text();
    if (!text) {
      return {} as T;
    }
    
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error('Invalid JSON response from server');
    }
  }

  async getAllSnapshotsForUser(userId: string): Promise<HiscoreSnapshot[]> {
    try {
      const response = await fetch(`${this.baseUrl}/v1/snapshot/${userId}`, {
        headers: {
          'Accept': 'application/json',
        },
      });
      const data = await this.handleResponse<GetAllSnapshotsForUserResponse>(response);
      return data.snapshots || [];
    } catch (error) {
      console.error('Failed to fetch snapshots for user:', userId, error);
      throw error;
    }
  }

  async getSnapshotNearestTimestamp(
    userId: string, 
    timestamp: number
  ): Promise<HiscoreSnapshot> {
    try {
      const response = await fetch(
        `${this.baseUrl}/v1/snapshot/${userId}/nearest/${timestamp}`,
        {
          headers: {
            'Accept': 'application/json',
          },
        }
      );
      const data = await this.handleResponse<GetSnapshotNearestTimestampResponse>(response);
      return data.snapshot;
    } catch (error) {
      console.error('Failed to fetch snapshot nearest timestamp:', { userId, timestamp }, error);
      throw error;
    }
  }

  async createSnapshot(snapshot: HiscoreSnapshot): Promise<HiscoreSnapshot> {
    try {
      const request: CreateSnapshotRequest = { snapshot };
      const response = await fetch(`${this.baseUrl}/v1/snapshot`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(request)
      });
      
      const data = await this.handleResponse<CreateSnapshotResponse>(response);
      return data.snapshot;
    } catch (error) {
      console.error('Failed to create snapshot:', error);
      throw error;
    }
  }

  async getSnapshotInterval(
    userId: string,
    startTime: Date,
    endTime: Date,
    aggregationWindow?: AggregationWindow
  ): Promise<GetSnapshotIntervalResponse> {
    const cacheKey = this.getIntervalCacheKey(userId, startTime, endTime, aggregationWindow);

    const inFlight = this.inFlightRequests.get(cacheKey);
    if (inFlight) {
      return inFlight;
    }

    const requestPromise = (async () => {
      try {
        const request: GetSnapshotIntervalRequest = {
          userId,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
          ...(aggregationWindow && { aggregationWindow })
        };

        const response = await fetch(`${this.baseUrl}/v1/snapshot/interval`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify(request)
        });

        const data = await this.handleResponse<GetSnapshotIntervalResponse>(response);
        return {
          snapshots: data.snapshots || [],
          totalSnapshots: data.totalSnapshots || 0,
          snapshotsWithGains: data.snapshotsWithGains || 0
        };
      } catch (error) {
        console.error('Failed to fetch snapshot interval:', { userId, startTime, endTime, aggregationWindow }, error);
        throw error;
      } finally {
        this.inFlightRequests.delete(cacheKey);
      }
    })();

    this.inFlightRequests.set(cacheKey, requestPromise);

    return requestPromise;
  }

  async getAllUsers(): Promise<User[]> {
    try {
      const response = await fetch(`${this.baseUrl}/v1/user`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });

      const data = await this.handleResponse<GetAllUsersResponse>(response);
      
      if (data && Array.isArray(data.users)) {
        return data.users;
      }
      
      return [];
    } catch (error) {
      console.error('Failed to fetch all users:', error);
      throw error;
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      await fetch(`${this.baseUrl}/health`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });
      return true;
    } catch (error) {
      console.error('Health check failed:', error);
      return false;
    }
  }

  async getLatestDelta(userId: string): Promise<HiscoreDelta> {
    try {
      const response = await fetch(`${this.baseUrl}/v1/delta/${userId}/latest`, {
        headers: {
          'Accept': 'application/json',
        },
      });
      const data = await this.handleResponse<GetLatestDeltaResponse>(response);
      return data.delta;
    } catch (error) {
      console.error('Failed to fetch latest delta:', userId, error);
      throw error;
    }
  }

  async getDeltaInterval(
    userId: string,
    startTime: Date,
    endTime: Date
  ): Promise<GetDeltaIntervalResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/v1/delta/interval`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          userId,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString()
        })
      });

      const data = await this.handleResponse<GetDeltaIntervalResponse>(response);
      return {
        deltas: data.deltas || [],
        totalDeltas: data.totalDeltas || 0
      };
    } catch (error) {
      console.error('Failed to fetch delta interval:', { userId, startTime, endTime }, error);
      throw error;
    }
  }

  async getDeltaSummary(
    userId: string,
    startTime: Date,
    endTime: Date
  ): Promise<GetDeltaSummaryResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/v1/delta/summary`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          userId,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString()
        })
      });

      return await this.handleResponse<GetDeltaSummaryResponse>(response);
    } catch (error) {
      console.error('Failed to fetch delta summary:', { userId, startTime, endTime }, error);
      throw error;
    }
  }

  async getSnapshotWithDeltas(
    userId: string,
    startTime: Date,
    endTime: Date
  ): Promise<GetSnapshotWithDeltasResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/v1/summary/delta`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/x-hazelmere-binary',
        },
        body: JSON.stringify({
          userId,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString()
        })
      });

      if (!response.ok) {
        const errorBody = await response.text().catch(() => '');
        let message = `HTTP ${response.status}: ${response.statusText}`;

        try {
          const errorJson = JSON.parse(errorBody);
          if (errorJson.message) {
            message = errorJson.message;
          }
        } catch {
          if (errorBody) {
            message = errorBody;
          }
        }

        const error: ApiError = {
          message,
          status: response.status,
        };
        throw error;
      }

      const buffer = await response.arrayBuffer();
      return decodeBinaryDeltaResponse(buffer, userId);
    } catch (error) {
      console.error('Failed to fetch snapshot with deltas:', { userId, startTime, endTime }, error);
      throw error;
    }
  }

  async getAllGroups(): Promise<Group[]> {
    try {
      const response = await fetch(`${this.baseUrl}/v1/group`, {
        headers: { 'Accept': 'application/json' },
      });
      const data = await this.handleResponse<GetAllGroupsResponse>(response);
      return data.groups || [];
    } catch (error) {
      console.error('Failed to fetch groups:', error);
      throw error;
    }
  }

  async getGroupRankHistory(groupId: string, days: number): Promise<GroupRankPoint[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/v1/group/${groupId}/snapshot/rank-history?days=${days}`,
        { headers: { 'Accept': 'application/json' } }
      );
      const data = await this.handleResponse<GetGroupRankHistoryResponse>(response);
      return data.points || [];
    } catch (error) {
      console.error('Failed to fetch group rank history:', { groupId, days }, error);
      throw error;
    }
  }

  async getGroupProgress(groupId: string, days: number): Promise<GroupProgress> {
    try {
      const response = await fetch(
        `${this.baseUrl}/v1/group/${groupId}/progress?days=${days}`,
        { headers: { 'Accept': 'application/json' } }
      );
      const data = await this.handleResponse<GetGroupProgressResponse>(response);
      return data.progress;
    } catch (error) {
      console.error('Failed to fetch group progress:', { groupId, days }, error);
      throw error;
    }
  }

  async getGroupGoals(groupId: string): Promise<GroupGoal[]> {
    try {
      const response = await fetch(`${this.baseUrl}/v1/group/${groupId}/goal`, {
        headers: { 'Accept': 'application/json' },
      });
      const data = await this.handleResponse<GetGroupGoalsResponse>(response);
      return data.goals || [];
    } catch (error) {
      console.error('Failed to fetch group goals:', { groupId }, error);
      throw error;
    }
  }
}

export const apiClient = new HazelmereApiClient();