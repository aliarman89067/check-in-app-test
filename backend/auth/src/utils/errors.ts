export class CustomErrors extends Error {
  statusCode: number;
  message: string;

  constructor({
    statusCode,
    message,
  }: {
    statusCode: number;
    message: string;
  }) {
    super();
    this.statusCode = statusCode;
    this.message = message;
  }
}
