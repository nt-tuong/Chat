import { API_CONFIG } from '@/constants/api';
import { IResponseModelProps } from '@/models/common';
import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  HttpStatusCode,
} from 'axios';

class Http {
  private retry: number;
  private subUrlMap: { [key: string]: any };
  private instance: AxiosInstance | null = null;

  constructor(upperName: string, rawStore: any) {
    this.subUrlMap = {};
    this.initialize(upperName, rawStore);
    this.retry = 0;
  }

  initialize(upperName: string, rawStore: any): void {
    // Implements Logic ...
  }

  initHttp(data: any = null): AxiosInstance {
    let baseURL: string = '';

    if (process.env.NODE_ENV === 'development') {
      baseURL = process.env.HOST_DEVELOPMENT || '';
    } else if (process.env.NODE_ENV === 'production') {
      baseURL = process.env.HOST_PRODUCTION || '';
    } else if (process.env.NODE_ENV === 'test') {
      baseURL = process.env.HOST_TEST || '';
    }

    const http = axios.create({
      baseURL: baseURL,
      withCredentials: false,
    });

    http.interceptors.request.use(
      async (config) => {
        try {
          const accessToken = null;

          if (data?.responseType) {
            config.responseType = data.responseType;
          }

          // TODO: get access token
          if (accessToken !== null) {
            config.headers = config.headers ?? {};
            config.headers.Authorization = `Bearer ${accessToken}`;
          }

          return config;
        } catch (error) {
          return config;
        }
      },
      (error) => {
        const { response } = error;

        return this.handleError(response);
      }
    );

    http.interceptors.response.use(
      (response) => {
        return response;
      },
      (error) => {
        const { response } = error;

        return this.handleError(response);
      }
    );

    if (this.instance === null && !data?.responseType) {
      this.instance = http;
    }

    return http;
  }

  private get http(): AxiosInstance {
    return this.instance !== null ? this.instance : this.initHttp();
  }

  async request<T = any, R = AxiosResponse<T>>(
    config: AxiosRequestConfig
  ): Promise<R> {
    return this.http.request(config);
  }

  get<T = any, R = AxiosResponse<T>>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<R> {
    return this.http.get<T, R>(url, config);
  }

  post<T = any, R = IResponseModelProps<T>>(
    url: string,
    data?: T,
    config?: AxiosRequestConfig
  ): Promise<R> {
    return this.http.post<T, R>(url, data, config);
  }

  postFile<T = any, R = IResponseModelProps<T>>(
    url: string,
    data?: T,
    config?: AxiosRequestConfig
  ): Promise<R> {
    let instancePostFile: AxiosInstance | null = null;
    instancePostFile = this.initHttp(data);

    return instancePostFile.post<T, R>(url, data, config);
  }

  put<T = any, R = AxiosResponse<IResponseModelProps<T>>, D = any>(
    url: string,
    data?: D,
    config?: AxiosRequestConfig
  ): Promise<R> {
    return this.http.put<T, R>(url, data, config);
  }

  delete<T = any, R = AxiosResponse<T>>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<R> {
    return this.http.delete<T, R>(url, config);
  }

  // Handle global app errors
  // We can handle generic app errors depending on the status code
  private async handleError(error: any) {
    if (!error) {
      return Promise.reject('');
    }
    const { status, config, data } = error;

    if (this.retry < API_CONFIG.MAX_RETRY_COUNT) {
      try {
        // Retry the request
        // console.log(`Retrying request... Attempt #${this.retry + 1}`);
        return await this.http.request(config); // send request again
      } catch (retryError) {
        return Promise.reject(retryError);
      }
    }

    switch (status) {
      case HttpStatusCode.Unauthorized:
        // TODO: Handle Unauthorized
        try {
        } catch (error) {
          // Handle error
          console.error(error);
        }
        break;

      case HttpStatusCode.InternalServerError:
        // TODO: Handle InternalServerError
        try {
        } catch (error) {
          // Handle error
          console.error(error);
        }
        break;

      default:
        break;
    }

    return Promise.reject(error);
  }
}

export const http = Http;
