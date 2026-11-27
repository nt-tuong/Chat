import { ModeTypeEnum } from '@/constants/enum';

export interface IResponseModelProps<T> {
  result: string;
  hasError: boolean;
  data: T;
  errors: IErrorModelProps[];
  disputil: string;
}

export interface IErrorModelProps {
  field: string; // のエラー発生したフィールド名
  code: string; // 発生したエラーのエラーコード
  message: string; // 発生したエラーのエラーメッセージ
}

export interface IModeModelProps {
  value: ModeTypeEnum;
}
