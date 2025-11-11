export class CustomErrors extends Error {
  statusCode: number;
  message: string;

  constructor({
    message,
    statusCode,
  }: {
    statusCode: number;
    message: string;
  }) {
    super();
    this.message = message;
    this.statusCode = statusCode;
  }
}
