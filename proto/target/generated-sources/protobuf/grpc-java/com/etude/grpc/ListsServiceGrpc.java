package com.etude.grpc;

import static io.grpc.MethodDescriptor.generateFullMethodName;

/**
 */
@javax.annotation.Generated(
    value = "by gRPC proto compiler (version 1.63.0)",
    comments = "Source: lists.proto")
@io.grpc.stub.annotations.GrpcGenerated
public final class ListsServiceGrpc {

  private ListsServiceGrpc() {}

  public static final java.lang.String SERVICE_NAME = "lists.ListsService";

  // Static method descriptors that strictly reflect the proto.
  private static volatile io.grpc.MethodDescriptor<com.etude.grpc.SurveyIdRequest,
      com.etude.grpc.ListsResponse> getGetListsBySurveyIdMethod;

  @io.grpc.stub.annotations.RpcMethod(
      fullMethodName = SERVICE_NAME + '/' + "GetListsBySurveyId",
      requestType = com.etude.grpc.SurveyIdRequest.class,
      responseType = com.etude.grpc.ListsResponse.class,
      methodType = io.grpc.MethodDescriptor.MethodType.UNARY)
  public static io.grpc.MethodDescriptor<com.etude.grpc.SurveyIdRequest,
      com.etude.grpc.ListsResponse> getGetListsBySurveyIdMethod() {
    io.grpc.MethodDescriptor<com.etude.grpc.SurveyIdRequest, com.etude.grpc.ListsResponse> getGetListsBySurveyIdMethod;
    if ((getGetListsBySurveyIdMethod = ListsServiceGrpc.getGetListsBySurveyIdMethod) == null) {
      synchronized (ListsServiceGrpc.class) {
        if ((getGetListsBySurveyIdMethod = ListsServiceGrpc.getGetListsBySurveyIdMethod) == null) {
          ListsServiceGrpc.getGetListsBySurveyIdMethod = getGetListsBySurveyIdMethod =
              io.grpc.MethodDescriptor.<com.etude.grpc.SurveyIdRequest, com.etude.grpc.ListsResponse>newBuilder()
              .setType(io.grpc.MethodDescriptor.MethodType.UNARY)
              .setFullMethodName(generateFullMethodName(SERVICE_NAME, "GetListsBySurveyId"))
              .setSampledToLocalTracing(true)
              .setRequestMarshaller(io.grpc.protobuf.ProtoUtils.marshaller(
                  com.etude.grpc.SurveyIdRequest.getDefaultInstance()))
              .setResponseMarshaller(io.grpc.protobuf.ProtoUtils.marshaller(
                  com.etude.grpc.ListsResponse.getDefaultInstance()))
              .setSchemaDescriptor(new ListsServiceMethodDescriptorSupplier("GetListsBySurveyId"))
              .build();
        }
      }
    }
    return getGetListsBySurveyIdMethod;
  }

  /**
   * Creates a new async stub that supports all call types for the service
   */
  public static ListsServiceStub newStub(io.grpc.Channel channel) {
    io.grpc.stub.AbstractStub.StubFactory<ListsServiceStub> factory =
      new io.grpc.stub.AbstractStub.StubFactory<ListsServiceStub>() {
        @java.lang.Override
        public ListsServiceStub newStub(io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
          return new ListsServiceStub(channel, callOptions);
        }
      };
    return ListsServiceStub.newStub(factory, channel);
  }

  /**
   * Creates a new blocking-style stub that supports unary and streaming output calls on the service
   */
  public static ListsServiceBlockingStub newBlockingStub(
      io.grpc.Channel channel) {
    io.grpc.stub.AbstractStub.StubFactory<ListsServiceBlockingStub> factory =
      new io.grpc.stub.AbstractStub.StubFactory<ListsServiceBlockingStub>() {
        @java.lang.Override
        public ListsServiceBlockingStub newStub(io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
          return new ListsServiceBlockingStub(channel, callOptions);
        }
      };
    return ListsServiceBlockingStub.newStub(factory, channel);
  }

  /**
   * Creates a new ListenableFuture-style stub that supports unary calls on the service
   */
  public static ListsServiceFutureStub newFutureStub(
      io.grpc.Channel channel) {
    io.grpc.stub.AbstractStub.StubFactory<ListsServiceFutureStub> factory =
      new io.grpc.stub.AbstractStub.StubFactory<ListsServiceFutureStub>() {
        @java.lang.Override
        public ListsServiceFutureStub newStub(io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
          return new ListsServiceFutureStub(channel, callOptions);
        }
      };
    return ListsServiceFutureStub.newStub(factory, channel);
  }

  /**
   */
  public interface AsyncService {

    /**
     */
    default void getListsBySurveyId(com.etude.grpc.SurveyIdRequest request,
        io.grpc.stub.StreamObserver<com.etude.grpc.ListsResponse> responseObserver) {
      io.grpc.stub.ServerCalls.asyncUnimplementedUnaryCall(getGetListsBySurveyIdMethod(), responseObserver);
    }
  }

  /**
   * Base class for the server implementation of the service ListsService.
   */
  public static abstract class ListsServiceImplBase
      implements io.grpc.BindableService, AsyncService {

    @java.lang.Override public final io.grpc.ServerServiceDefinition bindService() {
      return ListsServiceGrpc.bindService(this);
    }
  }

  /**
   * A stub to allow clients to do asynchronous rpc calls to service ListsService.
   */
  public static final class ListsServiceStub
      extends io.grpc.stub.AbstractAsyncStub<ListsServiceStub> {
    private ListsServiceStub(
        io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
      super(channel, callOptions);
    }

    @java.lang.Override
    protected ListsServiceStub build(
        io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
      return new ListsServiceStub(channel, callOptions);
    }

    /**
     */
    public void getListsBySurveyId(com.etude.grpc.SurveyIdRequest request,
        io.grpc.stub.StreamObserver<com.etude.grpc.ListsResponse> responseObserver) {
      io.grpc.stub.ClientCalls.asyncUnaryCall(
          getChannel().newCall(getGetListsBySurveyIdMethod(), getCallOptions()), request, responseObserver);
    }
  }

  /**
   * A stub to allow clients to do synchronous rpc calls to service ListsService.
   */
  public static final class ListsServiceBlockingStub
      extends io.grpc.stub.AbstractBlockingStub<ListsServiceBlockingStub> {
    private ListsServiceBlockingStub(
        io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
      super(channel, callOptions);
    }

    @java.lang.Override
    protected ListsServiceBlockingStub build(
        io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
      return new ListsServiceBlockingStub(channel, callOptions);
    }

    /**
     */
    public com.etude.grpc.ListsResponse getListsBySurveyId(com.etude.grpc.SurveyIdRequest request) {
      return io.grpc.stub.ClientCalls.blockingUnaryCall(
          getChannel(), getGetListsBySurveyIdMethod(), getCallOptions(), request);
    }
  }

  /**
   * A stub to allow clients to do ListenableFuture-style rpc calls to service ListsService.
   */
  public static final class ListsServiceFutureStub
      extends io.grpc.stub.AbstractFutureStub<ListsServiceFutureStub> {
    private ListsServiceFutureStub(
        io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
      super(channel, callOptions);
    }

    @java.lang.Override
    protected ListsServiceFutureStub build(
        io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
      return new ListsServiceFutureStub(channel, callOptions);
    }

    /**
     */
    public com.google.common.util.concurrent.ListenableFuture<com.etude.grpc.ListsResponse> getListsBySurveyId(
        com.etude.grpc.SurveyIdRequest request) {
      return io.grpc.stub.ClientCalls.futureUnaryCall(
          getChannel().newCall(getGetListsBySurveyIdMethod(), getCallOptions()), request);
    }
  }

  private static final int METHODID_GET_LISTS_BY_SURVEY_ID = 0;

  private static final class MethodHandlers<Req, Resp> implements
      io.grpc.stub.ServerCalls.UnaryMethod<Req, Resp>,
      io.grpc.stub.ServerCalls.ServerStreamingMethod<Req, Resp>,
      io.grpc.stub.ServerCalls.ClientStreamingMethod<Req, Resp>,
      io.grpc.stub.ServerCalls.BidiStreamingMethod<Req, Resp> {
    private final AsyncService serviceImpl;
    private final int methodId;

    MethodHandlers(AsyncService serviceImpl, int methodId) {
      this.serviceImpl = serviceImpl;
      this.methodId = methodId;
    }

    @java.lang.Override
    @java.lang.SuppressWarnings("unchecked")
    public void invoke(Req request, io.grpc.stub.StreamObserver<Resp> responseObserver) {
      switch (methodId) {
        case METHODID_GET_LISTS_BY_SURVEY_ID:
          serviceImpl.getListsBySurveyId((com.etude.grpc.SurveyIdRequest) request,
              (io.grpc.stub.StreamObserver<com.etude.grpc.ListsResponse>) responseObserver);
          break;
        default:
          throw new AssertionError();
      }
    }

    @java.lang.Override
    @java.lang.SuppressWarnings("unchecked")
    public io.grpc.stub.StreamObserver<Req> invoke(
        io.grpc.stub.StreamObserver<Resp> responseObserver) {
      switch (methodId) {
        default:
          throw new AssertionError();
      }
    }
  }

  public static final io.grpc.ServerServiceDefinition bindService(AsyncService service) {
    return io.grpc.ServerServiceDefinition.builder(getServiceDescriptor())
        .addMethod(
          getGetListsBySurveyIdMethod(),
          io.grpc.stub.ServerCalls.asyncUnaryCall(
            new MethodHandlers<
              com.etude.grpc.SurveyIdRequest,
              com.etude.grpc.ListsResponse>(
                service, METHODID_GET_LISTS_BY_SURVEY_ID)))
        .build();
  }

  private static abstract class ListsServiceBaseDescriptorSupplier
      implements io.grpc.protobuf.ProtoFileDescriptorSupplier, io.grpc.protobuf.ProtoServiceDescriptorSupplier {
    ListsServiceBaseDescriptorSupplier() {}

    @java.lang.Override
    public com.google.protobuf.Descriptors.FileDescriptor getFileDescriptor() {
      return com.etude.grpc.ListsProto.getDescriptor();
    }

    @java.lang.Override
    public com.google.protobuf.Descriptors.ServiceDescriptor getServiceDescriptor() {
      return getFileDescriptor().findServiceByName("ListsService");
    }
  }

  private static final class ListsServiceFileDescriptorSupplier
      extends ListsServiceBaseDescriptorSupplier {
    ListsServiceFileDescriptorSupplier() {}
  }

  private static final class ListsServiceMethodDescriptorSupplier
      extends ListsServiceBaseDescriptorSupplier
      implements io.grpc.protobuf.ProtoMethodDescriptorSupplier {
    private final java.lang.String methodName;

    ListsServiceMethodDescriptorSupplier(java.lang.String methodName) {
      this.methodName = methodName;
    }

    @java.lang.Override
    public com.google.protobuf.Descriptors.MethodDescriptor getMethodDescriptor() {
      return getServiceDescriptor().findMethodByName(methodName);
    }
  }

  private static volatile io.grpc.ServiceDescriptor serviceDescriptor;

  public static io.grpc.ServiceDescriptor getServiceDescriptor() {
    io.grpc.ServiceDescriptor result = serviceDescriptor;
    if (result == null) {
      synchronized (ListsServiceGrpc.class) {
        result = serviceDescriptor;
        if (result == null) {
          serviceDescriptor = result = io.grpc.ServiceDescriptor.newBuilder(SERVICE_NAME)
              .setSchemaDescriptor(new ListsServiceFileDescriptorSupplier())
              .addMethod(getGetListsBySurveyIdMethod())
              .build();
        }
      }
    }
    return result;
  }
}
